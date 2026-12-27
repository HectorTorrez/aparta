package store

import (
	"errors"
	"log/slog"
	"net/http"

	"aparta/backend/internal/httpx"
)

type Handler struct {
	service       *Service
	tokens        httpx.TokenVerifier
	logger        *slog.Logger
	uploadDir     string
	publicBaseURL string
	uploadLimit   *httpx.RateLimiter
}

func NewHandler(service *Service, tokens httpx.TokenVerifier, logger *slog.Logger) *Handler {
	if logger == nil {
		logger = slog.Default()
	}
	return &Handler{
		service:     service,
		tokens:      tokens,
		logger:      logger,
		uploadDir:   "./uploads",
		uploadLimit: httpx.NewRateLimiter(30, 30),
	}
}

func (h *Handler) WithMediaConfig(uploadDir, publicBaseURL string) *Handler {
	h.uploadDir = uploadDir
	h.publicBaseURL = publicBaseURL
	return h
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	requireAuth := httpx.RequireAuth(h.tokens, "No autorizado.")
	requireStoreAuth := httpx.RequireAuth(h.tokens, "Tu sesión expiró. Inicia sesión de nuevo.")

	mux.Handle("GET /store", requireStoreAuth(http.HandlerFunc(h.GetStore)))
	mux.Handle("PATCH /profile", requireAuth(http.HandlerFunc(h.UpdateProfile)))
	mux.Handle("POST /clients", requireAuth(http.HandlerFunc(h.CreateClient)))
	mux.Handle("PATCH /clients/{id}", requireAuth(http.HandlerFunc(h.UpdateClient)))
	mux.Handle("POST /products", requireAuth(http.HandlerFunc(h.CreateProduct)))
	mux.Handle("PATCH /products/{id}/stock", requireAuth(http.HandlerFunc(h.UpdateProductStock)))
	mux.Handle("DELETE /products/{id}", requireAuth(http.HandlerFunc(h.DeleteProduct)))
	mux.Handle("POST /reservations", requireAuth(http.HandlerFunc(h.CreateReservation)))
	mux.Handle("POST /reservations/{id}/payments", requireAuth(http.HandlerFunc(h.RecordPayment)))
	mux.Handle("POST /reservations/{id}/deliver", requireAuth(http.HandlerFunc(h.MarkDelivered)))
	mux.Handle("DELETE /reservations/{id}", requireAuth(http.HandlerFunc(h.CancelReservation)))
	mux.Handle("POST /reservations/{id}/share", requireAuth(http.HandlerFunc(h.CreatePublicLink)))
	mux.HandleFunc("GET /public/apartados/{token}", h.GetPublicSnapshot)
	mux.Handle("POST /uploads/photos", requireAuth(http.HandlerFunc(h.UploadPhoto)))
	mux.HandleFunc("GET /uploads/{filename}", h.ServeUploadedPhoto)
}

func (h *Handler) GetStore(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "Tu sesión expiró. Inicia sesión de nuevo.")
		return
	}
	result, err := h.service.GetStore(r.Context(), principal.UserID)
	if err != nil {
		if errors.Is(err, ErrUserNotFound) {
			httpx.WriteError(w, http.StatusUnauthorized, "Usuario no encontrado.")
			return
		}
		h.logger.Error("get store failed", "error", err, "user_id", principal.UserID)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos cargar tu tienda.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, result)
}

func (h *Handler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var body ProfileDTO
	if err := httpx.DecodeJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos inválidos.")
		return
	}
	updated, err := h.service.UpdateProfile(r.Context(), principal.UserID, body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrUserNotFound):
			httpx.WriteError(w, http.StatusUnauthorized, "Usuario no encontrado.")
		default:
			h.logger.Error("update profile failed", "error", err, "user_id", principal.UserID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos actualizar tu perfil.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, updated)
}

func (h *Handler) CreateClient(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var body ClientDTO
	if err := httpx.DecodeJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos del cliente inválidos.")
		return
	}
	created, err := h.service.CreateClient(r.Context(), principal.UserID, body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrDuplicatePhone):
			httpx.WriteError(w, http.StatusConflict, "Ya existe un cliente registrado con este número de teléfono.")
		case errors.Is(err, ErrConflict):
			httpx.WriteError(w, http.StatusConflict, "Ya existe un cliente con este identificador.")
		default:
			h.logger.Error("create client failed", "error", err, "user_id", principal.UserID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos guardar el cliente.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusCreated, created)
}

func (h *Handler) UpdateClient(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	clientID := r.PathValue("id")
	var body UpdateClientInput
	if err := httpx.DecodeJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos del cliente inválidos.")
		return
	}
	updated, err := h.service.UpdateClient(r.Context(), principal.UserID, clientID, body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrClientNotFound):
			httpx.WriteError(w, http.StatusNotFound, "Cliente no encontrado.")
		case errors.Is(err, ErrDuplicatePhone):
			httpx.WriteError(w, http.StatusConflict, "Ya existe otro cliente con este número de teléfono.")
		default:
			h.logger.Error("update client failed", "error", err, "user_id", principal.UserID, "client_id", clientID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos actualizar el cliente.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, updated)
}

func (h *Handler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var body ProductDTO
	if err := httpx.DecodeJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos del producto inválidos.")
		return
	}
	created, err := h.service.CreateProduct(r.Context(), principal.UserID, body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrConflict):
			httpx.WriteError(w, http.StatusConflict, "Ya existe un producto con este identificador.")
		default:
			h.logger.Error("create product failed", "error", err, "user_id", principal.UserID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos guardar el producto.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusCreated, created)
}

func (h *Handler) CreateReservation(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var body ReservationDTO
	if err := httpx.DecodeJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos del apartado inválidos.")
		return
	}
	created, err := h.service.CreateReservation(r.Context(), principal.UserID, body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrProductNotFound):
			httpx.WriteError(w, http.StatusNotFound, "Producto no encontrado.")
		case errors.Is(err, ErrOutOfStock):
			httpx.WriteError(w, http.StatusConflict, "Este producto ya no tiene unidades disponibles.")
		case errors.Is(err, ErrOverpayment):
			httpx.WriteError(w, http.StatusBadRequest, "El abono supera el total del apartado.")
		case errors.Is(err, ErrConflict):
			httpx.WriteError(w, http.StatusConflict, "Ya existe un apartado con este identificador.")
		default:
			h.logger.Error("create reservation failed", "error", err, "user_id", principal.UserID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos crear el apartado.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusCreated, created)
}

func (h *Handler) RecordPayment(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	reservationID := r.PathValue("id")
	var body PaymentDTO
	if err := httpx.DecodeJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos del abono inválidos.")
		return
	}
	recorded, err := h.service.RecordPayment(r.Context(), principal.UserID, reservationID, body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrReservationNotFound):
			httpx.WriteError(w, http.StatusNotFound, "Apartado no encontrado.")
		case errors.Is(err, ErrOverpayment):
			httpx.WriteError(w, http.StatusBadRequest, "El abono supera el saldo pendiente.")
		case errors.Is(err, ErrConflict):
			httpx.WriteError(w, http.StatusConflict, "Este abono ya fue registrado.")
		default:
			h.logger.Error("record payment failed", "error", err, "user_id", principal.UserID, "reservation_id", reservationID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos registrar el abono.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusCreated, recorded)
}

func (h *Handler) MarkDelivered(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	reservationID := r.PathValue("id")
	var body struct {
		Date string `json:"date"`
	}
	if err := httpx.DecodeOptionalJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos de entrega inválidos.")
		return
	}
	err := h.service.MarkDelivered(r.Context(), principal.UserID, reservationID, body.Date)
	if err != nil {
		var valErr *ValidationError
		if errors.As(err, &valErr) {
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
			return
		}
		if errors.Is(err, ErrReservationNotFound) {
			httpx.WriteError(w, http.StatusNotFound, "Apartado no encontrado.")
			return
		}
		h.logger.Error("mark delivered failed", "error", err, "user_id", principal.UserID, "reservation_id", reservationID)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos marcar la entrega.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) UpdateProductStock(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	productID := r.PathValue("id")
	var body struct {
		Stock int `json:"stock"`
	}
	if err := httpx.DecodeJSON(w, r, httpx.StoreMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Cantidad de stock inválida.")
		return
	}
	stock, err := h.service.UpdateProductStock(r.Context(), principal.UserID, productID, body.Stock)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrProductNotFound):
			httpx.WriteError(w, http.StatusNotFound, "Producto no encontrado.")
		default:
			h.logger.Error("update product stock failed", "error", err, "user_id", principal.UserID, "product_id", productID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos actualizar el stock.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]int{"stock": stock})
}

func (h *Handler) DeleteProduct(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	productID := r.PathValue("id")
	if err := h.service.DeleteProduct(r.Context(), principal.UserID, productID); err != nil {
		if errors.Is(err, ErrProductNotFound) {
			httpx.WriteError(w, http.StatusNotFound, "Producto no encontrado.")
			return
		}
		h.logger.Error("delete product failed", "error", err, "user_id", principal.UserID, "product_id", productID)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos eliminar el producto.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) CancelReservation(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	reservationID := r.PathValue("id")
	if err := h.service.CancelReservation(r.Context(), principal.UserID, reservationID); err != nil {
		if errors.Is(err, ErrReservationNotFound) {
			httpx.WriteError(w, http.StatusNotFound, "Apartado no encontrado.")
			return
		}
		h.logger.Error("cancel reservation failed", "error", err, "user_id", principal.UserID, "reservation_id", reservationID)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos cancelar el apartado.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}
