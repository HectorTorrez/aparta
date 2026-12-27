package auth

import (
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"aparta/backend/internal/httpx"
)

type Handler struct {
	service     *Service
	tokens      *TokenManager
	rateLimiter *httpx.RateLimiter
	loginLimit  *httpx.RateLimiter
	resetLimit  *httpx.RateLimiter
	logger      *slog.Logger
}

func NewHandler(service *Service, tokens *TokenManager, rateLimiter *httpx.RateLimiter, logger *slog.Logger) *Handler {
	if logger == nil {
		logger = slog.Default()
	}
	return &Handler{
		service:     service,
		tokens:      tokens,
		rateLimiter: rateLimiter,
		loginLimit:  httpx.NewRateLimiter(10, 20),
		resetLimit:  httpx.NewRateLimiter(1, 3),
		logger:      logger,
	}
}

func (h *Handler) RegisterRoutes(mux *http.ServeMux) {
	requireAuth := httpx.RequireAuth(h.tokens, "No autorizado.")
	limit := func(next http.HandlerFunc) http.Handler {
		if h.rateLimiter == nil {
			return next
		}
		return h.rateLimiter.Middleware(next)
	}

	refreshLimiter := httpx.NewRateLimiter(120, 60)
	refreshLimit := func(next http.HandlerFunc) http.Handler {
		return refreshLimiter.Middleware(next)
	}

	mux.HandleFunc("GET /health", h.Health)
	mux.Handle("POST /auth/register", limit(h.Register))
	mux.Handle("POST /auth/login", limit(h.Login))
	mux.Handle("POST /auth/apple", limit(h.AppleLogin))
	mux.Handle("POST /auth/refresh", refreshLimit(h.Refresh))
	mux.HandleFunc("POST /auth/logout", h.Logout)
	mux.Handle("GET /auth/me", requireAuth(http.HandlerFunc(h.Me)))
	mux.Handle("DELETE /auth/account", requireAuth(http.HandlerFunc(h.DeleteAccount)))
	mux.Handle("POST /auth/forgot-password", limit(h.ForgotPassword))
	mux.Handle("POST /auth/reset-password", limit(h.ResetPassword))
}

func accountKey(email string) string {
	return HashToken(strings.ToLower(strings.TrimSpace(email)))
}

func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	if err := h.service.Health(r.Context()); err != nil {
		httpx.WriteJSON(w, http.StatusServiceUnavailable, map[string]string{
			"status":   "degraded",
			"database": "disconnected",
		})
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]string{
		"status":   "ok",
		"database": "connected",
	})
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var body RegisterInput
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Formato de solicitud inválido.")
		return
	}
	session, err := h.service.Register(r.Context(), body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrEmailTaken):
			httpx.WriteError(w, http.StatusConflict, "Ya existe una cuenta registrada con este correo.")
		default:
			h.logger.Error("register failed", "error", err)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos crear tu cuenta.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusCreated, session)
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var body LoginInput
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Formato de solicitud inválido.")
		return
	}
	if !h.loginLimit.Allow(accountKey(body.Email), time.Now()) {
		w.Header().Set("Retry-After", "60")
		httpx.WriteError(w, http.StatusTooManyRequests, "Demasiados intentos. Espera un momento e intenta de nuevo.")
		return
	}
	session, err := h.service.Login(r.Context(), body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrInvalidCredentials):
			httpx.WriteError(w, http.StatusUnauthorized, "Correo o contraseña incorrectos.")
		default:
			h.logger.Error("login failed", "error", err)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos iniciar tu sesión.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, session)
}

func (h *Handler) AppleLogin(w http.ResponseWriter, r *http.Request) {
	var body AppleLoginInput
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Token de Apple requerido.")
		return
	}
	session, err := h.service.AppleLogin(r.Context(), body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrAppleVerification):
			httpx.WriteError(w, http.StatusUnauthorized, "No pudimos verificar tu cuenta de Apple.")
		default:
			h.logger.Error("apple login failed", "error", err)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos iniciar sesión con Apple.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, session)
}

func (h *Handler) Refresh(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RefreshToken string `json:"refreshToken"`
	}
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Token de actualización requerido.")
		return
	}
	session, err := h.service.Refresh(r.Context(), body.RefreshToken)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrUnauthorized):
			httpx.WriteError(w, http.StatusUnauthorized, "Tu sesión expiró. Inicia sesión de nuevo.")
		default:
			h.logger.Error("refresh failed", "error", err)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos renovar tu sesión.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, session)
}

func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RefreshToken string `json:"refreshToken"`
	}
	_ = httpx.DecodeOptionalJSON(w, r, httpx.DefaultMaxBodyBytes, &body)

	var userID string
	if token, ok := httpx.BearerToken(r); ok {
		if principal, err := h.tokens.VerifyPrincipal(token); err == nil {
			userID = principal.UserID
		}
	}
	if err := h.service.Logout(r.Context(), body.RefreshToken, userID); err != nil {
		h.logger.Error("logout revoke failed", "error", err)
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	user, err := h.service.Me(r.Context(), principal.UserID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.WriteError(w, http.StatusUnauthorized, "Usuario no encontrado.")
			return
		}
		h.logger.Error("me lookup failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "Error consultando tu perfil.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"user": user})
}

func (h *Handler) DeleteAccount(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	if err := h.service.DeleteAccount(r.Context(), principal.UserID); err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.WriteError(w, http.StatusNotFound, "Usuario no encontrado.")
			return
		}
		h.logger.Error("delete account failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos eliminar tu cuenta.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) ForgotPassword(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email string `json:"email"`
	}
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Formato de solicitud inválido.")
		return
	}
	if !h.resetLimit.Allow(accountKey(body.Email), time.Now()) {
		httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
		return
	}
	if err := h.service.ForgotPassword(r.Context(), body.Email); err != nil {
		var valErr *ValidationError
		if errors.As(err, &valErr) {
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
			return
		}
		if errors.Is(err, ErrPasswordResetUnavailable) {
			httpx.WriteError(w, http.StatusServiceUnavailable, "La recuperación por correo no está disponible en este momento. Escríbenos a soporte.")
			return
		}
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) ResetPassword(w http.ResponseWriter, r *http.Request) {
	var body ResetPasswordInput
	if err := httpx.DecodeJSON(w, r, httpx.DefaultMaxBodyBytes, &body); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Token inválido o contraseña muy corta.")
		return
	}
	err := h.service.ResetPassword(r.Context(), body)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrInvalidResetToken):
			httpx.WriteError(w, http.StatusBadRequest, "El enlace de recuperación expiró o no es válido.")
		default:
			h.logger.Error("reset password failed", "error", err)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos actualizar tu contraseña.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}
