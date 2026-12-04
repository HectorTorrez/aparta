package store

import (
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"strings"
	"unicode/utf8"

	"aparta/backend/internal/auth"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	productNameMax = 120
	categoryMax    = 40
	priceMax       = 999999.99
)

func tooLong(value string, max int) bool {
	return utf8.RuneCountInString(value) > max
}

type ProductDTO struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Category string  `json:"category"`
	Price    float64 `json:"price"`
	Image    string  `json:"image"`
	Stock    int     `json:"stock"`
}

type PaymentDTO struct {
	ID     string  `json:"id"`
	Amount float64 `json:"amount"`
	Date   string  `json:"date"`
}

type ReservationDTO struct {
	ID          string       `json:"id"`
	Client      string       `json:"client"`
	Phone       string       `json:"phone"`
	ProductID   string       `json:"productId"`
	Total       float64      `json:"total"`
	Payments    []PaymentDTO `json:"payments"`
	Date        string       `json:"date"`
	Due         string       `json:"due"`
	Delivered   bool         `json:"delivered,omitempty"`
	DeliveredAt string       `json:"deliveredAt,omitempty"`
}

type StoreDTO struct {
	Name         string           `json:"name"`
	Owner        string           `json:"owner"`
	Products     []ProductDTO     `json:"products"`
	Reservations []ReservationDTO `json:"reservations"`
}

type Handler struct {
	db     *pgxpool.Pool
	tokens *auth.TokenManager
}

func NewHandler(pool *pgxpool.Pool, tokens *auth.TokenManager) *Handler {
	return &Handler{db: pool, tokens: tokens}
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /store", h.GetStore)
	mux.HandleFunc("PATCH /profile", h.UpdateProfile)
	mux.HandleFunc("POST /products", h.CreateProduct)
	mux.HandleFunc("PATCH /products/{id}/stock", h.UpdateProductStock)
	mux.HandleFunc("DELETE /products/{id}", h.DeleteProduct)
	mux.HandleFunc("POST /reservations", h.CreateReservation)
	mux.HandleFunc("POST /reservations/{id}/payments", h.RecordPayment)
	mux.HandleFunc("POST /reservations/{id}/deliver", h.MarkDelivered)
	mux.HandleFunc("DELETE /reservations/{id}", h.CancelReservation)
}

func (h *Handler) GetStore(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Tu sesión expiró. Inicia sesión de nuevo.")
		return
	}

	var result StoreDTO
	result.Products = []ProductDTO{}
	result.Reservations = []ReservationDTO{}

	err = h.db.QueryRow(
		r.Context(),
		`SELECT store_name, owner FROM users WHERE id = $1`,
		claims.UserID,
	).Scan(&result.Name, &result.Owner)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Usuario no encontrado.")
		return
	}

	prodRows, err := h.db.Query(
		r.Context(),
		`SELECT id, name, category, price::float8, image, stock
		 FROM products WHERE user_id = $1 ORDER BY created_at ASC`,
		claims.UserID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos cargar tus productos.")
		return
	}
	defer prodRows.Close()
	for prodRows.Next() {
		var p ProductDTO
		if err := prodRows.Scan(&p.ID, &p.Name, &p.Category, &p.Price, &p.Image, &p.Stock); err != nil {
			writeError(w, http.StatusInternalServerError, "Error leyendo productos.")
			return
		}
		result.Products = append(result.Products, p)
	}

	resRows, err := h.db.Query(
		r.Context(),
		`SELECT id, client, phone, product_id, total::float8, date, due, delivered, delivered_at
		 FROM reservations WHERE user_id = $1 ORDER BY created_at DESC`,
		claims.UserID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos cargar tus apartados.")
		return
	}
	defer resRows.Close()

	indexByID := map[string]int{}
	for resRows.Next() {
		var res ReservationDTO
		res.Payments = []PaymentDTO{}
		if err := resRows.Scan(
			&res.ID, &res.Client, &res.Phone, &res.ProductID,
			&res.Total, &res.Date, &res.Due, &res.Delivered, &res.DeliveredAt,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "Error leyendo apartados.")
			return
		}
		indexByID[res.ID] = len(result.Reservations)
		result.Reservations = append(result.Reservations, res)
	}

	if len(result.Reservations) > 0 {
		payRows, err := h.db.Query(
			r.Context(),
			`SELECT reservation_id, id, amount::float8, date
			 FROM payments WHERE user_id = $1 ORDER BY created_at ASC`,
			claims.UserID,
		)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "No pudimos cargar los abonos.")
			return
		}
		defer payRows.Close()
		for payRows.Next() {
			var resID string
			var pay PaymentDTO
			if err := payRows.Scan(&resID, &pay.ID, &pay.Amount, &pay.Date); err != nil {
				writeError(w, http.StatusInternalServerError, "Error leyendo abonos.")
				return
			}
			if idx, ok := indexByID[resID]; ok {
				result.Reservations[idx].Payments = append(result.Reservations[idx].Payments, pay)
			}
		}
	}

	writeJSON(w, http.StatusOK, result)
}

func (h *Handler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var body struct {
		Owner string `json:"owner"`
		Name  string `json:"name"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "Datos inválidos.")
		return
	}
	owner := strings.TrimSpace(body.Owner)
	name := strings.TrimSpace(body.Name)
	if owner == "" || name == "" {
		writeError(w, http.StatusBadRequest, "Completa ambos nombres.")
		return
	}
	if tooLong(owner, auth.PersonNameMax) || tooLong(name, auth.StoreNameMax) {
		writeError(w, http.StatusBadRequest, "Usa máximo 80 caracteres en cada nombre.")
		return
	}
	_, err = h.db.Exec(
		r.Context(),
		`UPDATE users SET owner = $1, store_name = $2, updated_at = NOW() WHERE id = $3`,
		owner, name, claims.UserID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos actualizar tu perfil.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"owner": owner, "name": name})
}

func (h *Handler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var body ProductDTO
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "Datos del producto inválidos.")
		return
	}
	body.ID = strings.TrimSpace(body.ID)
	body.Name = strings.TrimSpace(body.Name)
	body.Category = strings.TrimSpace(body.Category)
	if body.Category == "" {
		body.Category = "Otros"
	}
	if body.ID == "" || body.Name == "" || body.Price <= 0 || body.Stock < 1 || body.Image == "" {
		writeError(w, http.StatusBadRequest, "Completa todos los campos del producto.")
		return
	}
	if tooLong(body.Name, productNameMax) || tooLong(body.Category, categoryMax) {
		writeError(w, http.StatusBadRequest, "El nombre o la categoría del producto es demasiado largo.")
		return
	}
	if body.Price > priceMax {
		writeError(w, http.StatusBadRequest, "El precio no puede superar $999,999.99.")
		return
	}
	_, err = h.db.Exec(
		r.Context(),
		`INSERT INTO products (id, user_id, name, category, price, image, stock)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
		body.ID, claims.UserID, body.Name, body.Category, roundCents(body.Price), body.Image, body.Stock,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos guardar el producto.")
		return
	}
	writeJSON(w, http.StatusCreated, body)
}

func (h *Handler) CreateReservation(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var body ReservationDTO
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "Datos del apartado inválidos.")
		return
	}
	body.ID = strings.TrimSpace(body.ID)
	body.Client = strings.Join(strings.Fields(body.Client), " ")
	if body.ID == "" || body.Client == "" || body.ProductID == "" {
		writeError(w, http.StatusBadRequest, "Faltan datos para crear el apartado.")
		return
	}
	if tooLong(body.Client, auth.PersonNameMax) {
		writeError(w, http.StatusBadRequest, "Usa máximo 80 caracteres en el nombre del cliente.")
		return
	}

	tx, err := h.db.Begin(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos iniciar la operación.")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()

	var stock int
	var price float64
	err = tx.QueryRow(
		r.Context(),
		`SELECT stock, price::float8 FROM products WHERE user_id = $1 AND id = $2 FOR UPDATE`,
		claims.UserID, body.ProductID,
	).Scan(&stock, &price)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, http.StatusNotFound, "Producto no encontrado.")
			return
		}
		writeError(w, http.StatusInternalServerError, "No pudimos consultar el producto.")
		return
	}
	if stock <= 0 {
		writeError(w, http.StatusConflict, "Este producto ya no tiene unidades disponibles.")
		return
	}

	_, err = tx.Exec(
		r.Context(),
		`UPDATE products SET stock = stock - 1 WHERE user_id = $1 AND id = $2`,
		claims.UserID, body.ProductID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos actualizar el stock.")
		return
	}

	total := roundCents(price)
	_, err = tx.Exec(
		r.Context(),
		`INSERT INTO reservations (id, user_id, product_id, client, phone, total, date, due, delivered)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE)`,
		body.ID, claims.UserID, body.ProductID, body.Client, body.Phone, total, body.Date, body.Due,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos crear el apartado.")
		return
	}

	for _, pay := range body.Payments {
		if pay.Amount <= 0 {
			continue
		}
		_, err = tx.Exec(
			r.Context(),
			`INSERT INTO payments (id, user_id, reservation_id, amount, date)
			 VALUES ($1, $2, $3, $4, $5)`,
			pay.ID, claims.UserID, body.ID, roundCents(pay.Amount), pay.Date,
		)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "No pudimos registrar el primer abono.")
			return
		}
	}

	if err := tx.Commit(r.Context()); err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos guardar el apartado.")
		return
	}
	body.Total = total
	writeJSON(w, http.StatusCreated, body)
}

func (h *Handler) RecordPayment(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	reservationID := r.PathValue("id")
	var body PaymentDTO
	if err := decodeJSON(r, &body); err != nil || body.ID == "" || body.Amount <= 0 || body.Date == "" {
		writeError(w, http.StatusBadRequest, "Datos del abono inválidos.")
		return
	}

	var total float64
	var paidSoFar float64
	err = h.db.QueryRow(
		r.Context(),
		`SELECT r.total::float8, COALESCE((SELECT SUM(amount)::float8 FROM payments p WHERE p.user_id = r.user_id AND p.reservation_id = r.id), 0)
		 FROM reservations r WHERE r.user_id = $1 AND r.id = $2`,
		claims.UserID, reservationID,
	).Scan(&total, &paidSoFar)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, http.StatusNotFound, "Apartado no encontrado.")
			return
		}
		writeError(w, http.StatusInternalServerError, "No pudimos consultar el apartado.")
		return
	}
	remaining := roundCents(total - paidSoFar)
	amount := roundCents(body.Amount)
	if amount > remaining {
		writeError(w, http.StatusBadRequest, "El abono supera el saldo pendiente.")
		return
	}

	_, err = h.db.Exec(
		r.Context(),
		`INSERT INTO payments (id, user_id, reservation_id, amount, date)
		 VALUES ($1, $2, $3, $4, $5)`,
		body.ID, claims.UserID, reservationID, amount, body.Date,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos registrar el abono.")
		return
	}
	body.Amount = amount
	writeJSON(w, http.StatusCreated, body)
}

func (h *Handler) MarkDelivered(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	reservationID := r.PathValue("id")
	var body struct {
		Date string `json:"date"`
	}
	if r.ContentLength != 0 {
		if err := decodeJSON(r, &body); err != nil {
			writeError(w, http.StatusBadRequest, "Datos de entrega inválidos.")
			return
		}
	}
	tag, err := h.db.Exec(
		r.Context(),
		`UPDATE reservations
		 SET delivered_at = CASE WHEN delivered THEN delivered_at ELSE COALESCE(NULLIF($3, ''), TO_CHAR(NOW(), 'YYYY-MM-DD')) END,
		     delivered = TRUE
		 WHERE user_id = $1 AND id = $2`,
		claims.UserID, reservationID, strings.TrimSpace(body.Date),
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos marcar la entrega.")
		return
	}
	if tag.RowsAffected() == 0 {
		writeError(w, http.StatusNotFound, "Apartado no encontrado.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) UpdateProductStock(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	productID := r.PathValue("id")
	var body struct {
		Stock int `json:"stock"`
	}
	if err := decodeJSON(r, &body); err != nil || body.Stock < 0 {
		writeError(w, http.StatusBadRequest, "Cantidad de stock inválida.")
		return
	}
	tag, err := h.db.Exec(
		r.Context(),
		`UPDATE products SET stock = $1 WHERE user_id = $2 AND id = $3`,
		body.Stock, claims.UserID, productID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos actualizar el stock.")
		return
	}
	if tag.RowsAffected() == 0 {
		writeError(w, http.StatusNotFound, "Producto no encontrado.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]int{"stock": body.Stock})
}

func (h *Handler) DeleteProduct(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	productID := r.PathValue("id")
	tag, err := h.db.Exec(
		r.Context(),
		`DELETE FROM products WHERE user_id = $1 AND id = $2`,
		claims.UserID, productID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos eliminar el producto.")
		return
	}
	if tag.RowsAffected() == 0 {
		writeError(w, http.StatusNotFound, "Producto no encontrado.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) CancelReservation(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticate(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	reservationID := r.PathValue("id")

	tx, err := h.db.Begin(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos cancelar el apartado.")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()

	var productID string
	var delivered bool
	err = tx.QueryRow(
		r.Context(),
		`SELECT product_id, delivered FROM reservations WHERE user_id = $1 AND id = $2 FOR UPDATE`,
		claims.UserID, reservationID,
	).Scan(&productID, &delivered)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, http.StatusNotFound, "Apartado no encontrado.")
			return
		}
		writeError(w, http.StatusInternalServerError, "No pudimos consultar el apartado.")
		return
	}

	_, err = tx.Exec(
		r.Context(),
		`DELETE FROM reservations WHERE user_id = $1 AND id = $2`,
		claims.UserID, reservationID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos cancelar el apartado.")
		return
	}

	if !delivered {
		_, _ = tx.Exec(
			r.Context(),
			`UPDATE products SET stock = stock + 1 WHERE user_id = $1 AND id = $2`,
			claims.UserID, productID,
		)
	}

	if err := tx.Commit(r.Context()); err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos completar la cancelación.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) authenticate(r *http.Request) (*auth.Claims, error) {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") {
		return nil, errors.New("missing bearer")
	}
	return h.tokens.VerifyAccessToken(strings.TrimPrefix(header, "Bearer "))
}

func roundCents(v float64) float64 {
	return math.Round(v*100) / 100
}

func decodeJSON(r *http.Request, target any) error {
	defer r.Body.Close()
	return json.NewDecoder(http.MaxBytesReader(nil, r.Body, 2<<20)).Decode(target)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
