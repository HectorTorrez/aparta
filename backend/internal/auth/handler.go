package auth

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	PersonNameMax = 80
	StoreNameMax  = 80
)

var emailPattern = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]{2,}$`)

type UserDTO struct {
	ID        string `json:"id"`
	Email     string `json:"email"`
	Owner     string `json:"owner"`
	StoreName string `json:"storeName"`
	Provider  string `json:"provider"`
}

type SessionDTO struct {
	AccessToken  string  `json:"accessToken"`
	RefreshToken string  `json:"refreshToken"`
	ExpiresAt    int64   `json:"expiresAt"`
	User         UserDTO `json:"user"`
}

type Handler struct {
	db     *pgxpool.Pool
	tokens *TokenManager
	apple  *AppleVerifier
}

func NewHandler(pool *pgxpool.Pool, tokens *TokenManager, apple *AppleVerifier) *Handler {
	return &Handler{db: pool, tokens: tokens, apple: apple}
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /health", h.Health)
	mux.HandleFunc("POST /auth/register", h.Register)
	mux.HandleFunc("POST /auth/login", h.Login)
	mux.HandleFunc("POST /auth/apple", h.AppleLogin)
	mux.HandleFunc("POST /auth/refresh", h.Refresh)
	mux.HandleFunc("POST /auth/logout", h.Logout)
	mux.HandleFunc("GET /auth/me", h.Me)
	mux.HandleFunc("POST /auth/forgot-password", h.ForgotPassword)
	mux.HandleFunc("POST /auth/reset-password", h.ResetPassword)
}

func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	if err := h.db.Ping(r.Context()); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{
			"status":   "degraded",
			"database": "disconnected",
		})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"status":   "ok",
		"database": "connected",
	})
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Owner     string `json:"owner"`
		StoreName string `json:"storeName"`
		Email     string `json:"email"`
		Password  string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "Formato de solicitud inválido.")
		return
	}
	owner := strings.TrimSpace(body.Owner)
	storeName := strings.TrimSpace(body.StoreName)
	email := strings.ToLower(strings.TrimSpace(body.Email))
	if len(owner) < 2 || len(storeName) < 2 {
		writeError(w, http.StatusBadRequest, "Completa tu nombre y el nombre de tu negocio.")
		return
	}
	if utf8.RuneCountInString(owner) > PersonNameMax || utf8.RuneCountInString(storeName) > StoreNameMax {
		writeError(w, http.StatusBadRequest, "Usa máximo 80 caracteres en cada nombre.")
		return
	}
	if !emailPattern.MatchString(email) {
		writeError(w, http.StatusBadRequest, "Escribe un correo electrónico válido.")
		return
	}
	if len(body.Password) < 8 {
		writeError(w, http.StatusBadRequest, "La contraseña debe tener al menos 8 caracteres.")
		return
	}

	hash, err := HashPassword(body.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos procesar tu contraseña.")
		return
	}

	var user UserDTO
	err = h.db.QueryRow(
		r.Context(),
		`INSERT INTO users (email, password_hash, owner, store_name, provider)
		 VALUES ($1, $2, $3, $4, 'email')
		 RETURNING id::text, email, owner, store_name, provider`,
		email, hash, owner, storeName,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			writeError(w, http.StatusConflict, "Ya existe una cuenta registrada con este correo.")
			return
		}
		writeError(w, http.StatusInternalServerError, "No pudimos crear tu cuenta.")
		return
	}

	session, err := h.issueSession(r.Context(), user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos iniciar tu sesión.")
		return
	}
	writeJSON(w, http.StatusCreated, session)
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "Formato de solicitud inválido.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	if !emailPattern.MatchString(email) || body.Password == "" {
		writeError(w, http.StatusBadRequest, "Ingresa tu correo y contraseña.")
		return
	}

	var user UserDTO
	var passwordHash *string
	err := h.db.QueryRow(
		r.Context(),
		`SELECT id::text, email, owner, store_name, provider, password_hash
		 FROM users WHERE email = $1`,
		email,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider, &passwordHash)
	if err != nil || passwordHash == nil || !CheckPassword(*passwordHash, body.Password) {
		writeError(w, http.StatusUnauthorized, "Correo o contraseña incorrectos.")
		return
	}

	session, err := h.issueSession(r.Context(), user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos iniciar tu sesión.")
		return
	}
	writeJSON(w, http.StatusOK, session)
}

func (h *Handler) AppleLogin(w http.ResponseWriter, r *http.Request) {
	var body struct {
		IdentityToken string `json:"identityToken"`
		Email         string `json:"email"`
		FullName      string `json:"fullName"`
	}
	if err := decodeJSON(r, &body); err != nil || strings.TrimSpace(body.IdentityToken) == "" {
		writeError(w, http.StatusBadRequest, "Token de Apple requerido.")
		return
	}
	claims, err := h.apple.Verify(r.Context(), body.IdentityToken)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No pudimos verificar tu cuenta de Apple.")
		return
	}

	email := strings.ToLower(strings.TrimSpace(claims.Email))
	if email == "" {
		email = strings.ToLower(strings.TrimSpace(body.Email))
	}
	if email == "" {
		email = strings.ToLower(claims.Subject) + "@appleid.aparta.local"
	}
	owner := strings.TrimSpace(body.FullName)
	if owner == "" {
		owner = strings.Split(email, "@")[0]
	}

	var user UserDTO
	err = h.db.QueryRow(
		r.Context(),
		`INSERT INTO users (email, owner, store_name, provider)
		 VALUES ($1, $2, 'Mi tiendita', 'apple')
		 ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
		 RETURNING id::text, email, owner, store_name, provider`,
		email, owner,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos iniciar sesión con Apple.")
		return
	}

	session, err := h.issueSession(r.Context(), user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos crear tu sesión.")
		return
	}
	writeJSON(w, http.StatusOK, session)
}

func (h *Handler) Refresh(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RefreshToken string `json:"refreshToken"`
	}
	if err := decodeJSON(r, &body); err != nil || strings.TrimSpace(body.RefreshToken) == "" {
		writeError(w, http.StatusBadRequest, "Token de actualización requerido.")
		return
	}
	tokenHash := HashToken(body.RefreshToken)

	var tokenID string
	var user UserDTO
	err := h.db.QueryRow(
		r.Context(),
		`SELECT rt.id::text, u.id::text, u.email, u.owner, u.store_name, u.provider
		 FROM refresh_tokens rt
		 JOIN users u ON u.id = rt.user_id
		 WHERE rt.token_hash = $1 AND rt.revoked_at IS NULL AND rt.expires_at > NOW()`,
		tokenHash,
	).Scan(&tokenID, &user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Tu sesión expiró. Inicia sesión de nuevo.")
		return
	}

	_, _ = h.db.Exec(
		r.Context(),
		`UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1`,
		tokenID,
	)

	session, err := h.issueSession(r.Context(), user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos renovar tu sesión.")
		return
	}
	writeJSON(w, http.StatusOK, session)
}

func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RefreshToken string `json:"refreshToken"`
	}
	_ = decodeJSON(r, &body)
	if body.RefreshToken != "" {
		_, _ = h.db.Exec(
			r.Context(),
			`UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`,
			HashToken(body.RefreshToken),
		)
	} else if claims, err := h.authenticateRequest(r); err == nil {
		_, _ = h.db.Exec(
			r.Context(),
			`UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
			claims.UserID,
		)
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	claims, err := h.authenticateRequest(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	var user UserDTO
	err = h.db.QueryRow(
		r.Context(),
		`SELECT id::text, email, owner, store_name, provider FROM users WHERE id = $1`,
		claims.UserID,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, http.StatusUnauthorized, "Usuario no encontrado.")
			return
		}
		writeError(w, http.StatusInternalServerError, "Error consultando tu perfil.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"user": user})
}

func (h *Handler) ForgotPassword(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email string `json:"email"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "Formato de solicitud inválido.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	if !emailPattern.MatchString(email) {
		writeError(w, http.StatusBadRequest, "Escribe un correo electrónico válido.")
		return
	}

	var userID string
	err := h.db.QueryRow(r.Context(), `SELECT id::text FROM users WHERE email = $1`, email).Scan(&userID)
	if err == nil {
		rawToken, tokenErr := GenerateOpaqueToken()
		if tokenErr == nil {
			_, _ = h.db.Exec(
				r.Context(),
				`INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
				userID, HashToken(rawToken), time.Now().UTC().Add(30*time.Minute),
			)
			log.Printf("[dev-reset] email=%s token=%s", email, rawToken)
		}
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) ResetPassword(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Token       string `json:"token"`
		NewPassword string `json:"newPassword"`
	}
	if err := decodeJSON(r, &body); err != nil || body.Token == "" || len(body.NewPassword) < 8 {
		writeError(w, http.StatusBadRequest, "Token inválido o contraseña muy corta.")
		return
	}

	var resetID, userID string
	err := h.db.QueryRow(
		r.Context(),
		`SELECT id::text, user_id::text FROM password_resets
		 WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()`,
		HashToken(body.Token),
	).Scan(&resetID, &userID)
	if err != nil {
		writeError(w, http.StatusBadRequest, "El enlace de recuperación expiró o no es válido.")
		return
	}

	hash, err := HashPassword(body.NewPassword)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos actualizar tu contraseña.")
		return
	}

	_, err = h.db.Exec(
		r.Context(),
		`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
		hash, userID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "No pudimos actualizar tu contraseña.")
		return
	}
	_, _ = h.db.Exec(r.Context(), `UPDATE password_resets SET used_at = NOW() WHERE id = $1`, resetID)
	_, _ = h.db.Exec(r.Context(), `UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1`, userID)

	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) issueSession(ctx context.Context, user UserDTO) (SessionDTO, error) {
	accessToken, expiresAt, err := h.tokens.SignAccessToken(user.ID, user.Email)
	if err != nil {
		return SessionDTO{}, err
	}
	refreshToken, err := GenerateOpaqueToken()
	if err != nil {
		return SessionDTO{}, err
	}
	_, err = h.db.Exec(
		ctx,
		`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
		user.ID, HashToken(refreshToken), time.Now().UTC().Add(h.tokens.RefreshTTL()),
	)
	if err != nil {
		return SessionDTO{}, err
	}
	return SessionDTO{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		ExpiresAt:    expiresAt.UnixMilli(),
		User:         user,
	}, nil
}

func (h *Handler) authenticateRequest(r *http.Request) (*Claims, error) {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") {
		return nil, errors.New("missing bearer token")
	}
	return h.tokens.VerifyAccessToken(strings.TrimPrefix(header, "Bearer "))
}

func decodeJSON(r *http.Request, target any) error {
	defer r.Body.Close()
	return json.NewDecoder(http.MaxBytesReader(nil, r.Body, 1<<20)).Decode(target)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
