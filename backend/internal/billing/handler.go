package billing

import (
	"errors"
	"io"
	"log/slog"
	"net/http"

	"aparta/backend/internal/httpx"
)

const webhookMaxBodyBytes = 64 << 10

type Handler struct {
	service *Service
	tokens  httpx.TokenVerifier
	limiter *httpx.RateLimiter
	logger  *slog.Logger
}

func NewHandler(service *Service, tokens httpx.TokenVerifier, limiter *httpx.RateLimiter, logger *slog.Logger) *Handler {
	if logger == nil {
		logger = slog.Default()
	}
	return &Handler{service: service, tokens: tokens, limiter: limiter, logger: logger}
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	requireAuth := httpx.RequireAuth(h.tokens, "Tu sesión expiró. Inicia sesión de nuevo.")
	protected := func(run func(http.ResponseWriter, *http.Request, string)) http.Handler {
		return requireAuth(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			principal, ok := httpx.PrincipalFromContext(r.Context())
			if !ok {
				httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
				return
			}
			run(w, r, principal.UserID)
		}))
	}

	mux.Handle("GET /billing", protected(h.getStatus))
	mux.Handle("POST /billing/trial", protected(h.startTrial))
	mux.Handle("POST /billing/checkouts", h.limiter.Middleware(protected(h.createCheckout)))
	mux.Handle("POST /billing/checkouts/{id}/confirm", protected(h.confirmCheckout))
	mux.HandleFunc("POST /billing/webhooks/wompi", h.wompiWebhook)
	mux.Handle("GET /brand", protected(h.getBrand))
	mux.Handle("PUT /brand", protected(h.saveBrand))
}

func (h *Handler) getStatus(w http.ResponseWriter, r *http.Request, userID string) {
	status, err := h.service.Status(r.Context(), userID)
	h.respond(w, userID, status, err)
}

func (h *Handler) startTrial(w http.ResponseWriter, r *http.Request, userID string) {
	status, err := h.service.StartTrial(r.Context(), userID)
	h.respond(w, userID, status, err)
}

func (h *Handler) createCheckout(w http.ResponseWriter, r *http.Request, userID string) {
	var body struct {
		Cycle string `json:"cycle"`
	}
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Elige un plan mensual o anual.")
		return
	}
	checkout, err := h.service.CreateCheckout(r.Context(), userID, body.Cycle)
	h.respond(w, userID, checkout, err)
}

func (h *Handler) confirmCheckout(w http.ResponseWriter, r *http.Request, userID string) {
	confirmation, err := h.service.ConfirmCheckout(r.Context(), userID, r.PathValue("id"))
	h.respond(w, userID, confirmation, err)
}

func (h *Handler) getBrand(w http.ResponseWriter, r *http.Request, userID string) {
	brand, err := h.service.GetBrand(r.Context(), userID)
	h.respond(w, userID, brand, err)
}

func (h *Handler) saveBrand(w http.ResponseWriter, r *http.Request, userID string) {
	var body BrandDTO
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Datos de la marca inválidos.")
		return
	}
	brand, err := h.service.SaveBrand(r.Context(), userID, body)
	h.respond(w, userID, brand, err)
}

func (h *Handler) wompiWebhook(w http.ResponseWriter, r *http.Request) {
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, webhookMaxBodyBytes))
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Solicitud inválida.")
		return
	}
	err = h.service.HandleWebhook(r.Context(), body, r.Header.Get("wompi_hash"))
	switch {
	case err == nil:
		httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
	case errors.Is(err, ErrInvalidSignature):
		h.logger.Warn("payment webhook rejected: invalid signature")
		httpx.WriteError(w, http.StatusUnauthorized, "Firma inválida.")
	case errors.Is(err, ErrInvalidWebhookBody):
		httpx.WriteError(w, http.StatusBadRequest, "Solicitud inválida.")
	default:
		h.logger.Error("payment webhook failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos procesar el pago.")
	}
}

func (h *Handler) respond(w http.ResponseWriter, userID string, payload any, err error) {
	var invalid *ValidationError
	switch {
	case err == nil:
		httpx.WriteJSON(w, http.StatusOK, payload)
	case errors.As(err, &invalid):
		httpx.WriteError(w, http.StatusBadRequest, invalid.Message)
	case errors.Is(err, ErrTrialUsed):
		httpx.WriteError(w, http.StatusConflict, "Ya usaste tu prueba gratis.")
	case errors.Is(err, ErrCheckoutNotFound):
		httpx.WriteError(w, http.StatusNotFound, "No encontramos este pago.")
	case errors.Is(err, ErrProRequired):
		httpx.WriteError(w, http.StatusForbidden, "Necesitas Aparta Pro para guardar tu marca.")
	case errors.Is(err, ErrPaymentsDisabled):
		httpx.WriteError(w, http.StatusServiceUnavailable, "Los pagos no están disponibles por ahora.")
	default:
		h.logger.Error("billing request failed", "error", err, "user_id", userID)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos completar la solicitud. Intenta de nuevo.")
	}
}
