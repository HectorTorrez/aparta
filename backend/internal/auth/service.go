package auth

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"log/slog"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

var emailPattern = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]{2,}$`)

type Service struct {
	repo           Repository
	tokens         *TokenManager
	apple          AppleTokenVerifier
	logger         *slog.Logger
	logResetTokens bool
}

func NewService(repo Repository, tokens *TokenManager, apple AppleTokenVerifier, logger *slog.Logger, logResetTokens bool) *Service {
	if logger == nil {
		logger = slog.Default()
	}
	return &Service{
		repo:           repo,
		tokens:         tokens,
		apple:          apple,
		logger:         logger,
		logResetTokens: logResetTokens,
	}
}

func (s *Service) Health(ctx context.Context) error {
	return s.repo.Ping(ctx)
}

func (s *Service) Register(ctx context.Context, input RegisterInput) (SessionDTO, error) {
	owner := strings.TrimSpace(input.Owner)
	storeName := strings.TrimSpace(input.StoreName)
	email := strings.ToLower(strings.TrimSpace(input.Email))

	if utf8.RuneCountInString(owner) < 2 || utf8.RuneCountInString(storeName) < 2 {
		return SessionDTO{}, &ValidationError{Message: "Completa tu nombre y el nombre de tu negocio."}
	}
	if utf8.RuneCountInString(owner) > PersonNameMax || utf8.RuneCountInString(storeName) > StoreNameMax {
		return SessionDTO{}, &ValidationError{Message: "Usa máximo 80 caracteres en cada nombre."}
	}
	if !emailPattern.MatchString(email) {
		return SessionDTO{}, &ValidationError{Message: "Escribe un correo electrónico válido."}
	}
	if err := validatePassword(input.Password); err != nil {
		return SessionDTO{}, err
	}

	hash, err := HashPassword(input.Password)
	if err != nil {
		return SessionDTO{}, err
	}

	user, err := s.repo.CreateUser(ctx, email, hash, owner, storeName, "email")
	if err != nil {
		return SessionDTO{}, err
	}
	return s.issueSession(ctx, user)
}

func (s *Service) Login(ctx context.Context, input LoginInput) (SessionDTO, error) {
	email := strings.ToLower(strings.TrimSpace(input.Email))
	if !emailPattern.MatchString(email) || input.Password == "" {
		return SessionDTO{}, &ValidationError{Message: "Ingresa tu correo y contraseña."}
	}

	user, passwordHash, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			_ = CheckPassword(dummyPasswordHash(), input.Password)
			return SessionDTO{}, ErrInvalidCredentials
		}
		return SessionDTO{}, err
	}
	if passwordHash == nil {
		_ = CheckPassword(dummyPasswordHash(), input.Password)
		return SessionDTO{}, ErrInvalidCredentials
	}
	if !CheckPassword(*passwordHash, input.Password) {
		return SessionDTO{}, ErrInvalidCredentials
	}

	return s.issueSession(ctx, user)
}

func (s *Service) AppleLogin(ctx context.Context, input AppleLoginInput) (SessionDTO, error) {
	if strings.TrimSpace(input.IdentityToken) == "" {
		return SessionDTO{}, &ValidationError{Message: "Token de Apple requerido."}
	}
	claims, err := s.apple.Verify(ctx, input.IdentityToken)
	if err != nil {
		return SessionDTO{}, ErrAppleVerification
	}
	if claims.Nonce != "" || strings.TrimSpace(input.Nonce) != "" {
		rawNonce := strings.TrimSpace(input.Nonce)
		if rawNonce == "" || claims.Nonce == "" {
			return SessionDTO{}, ErrAppleVerification
		}
		sum := sha256.Sum256([]byte(rawNonce))
		expected := hex.EncodeToString(sum[:])
		if subtle.ConstantTimeCompare([]byte(strings.ToLower(claims.Nonce)), []byte(expected)) != 1 {
			return SessionDTO{}, ErrAppleVerification
		}
	}

	email := strings.ToLower(strings.TrimSpace(claims.Email))
	if email == "" {
		email = strings.ToLower(strings.TrimSpace(claims.Subject)) + "@appleid.aparta.local"
	}
	owner := strings.TrimSpace(input.FullName)
	if owner == "" {
		owner = strings.Split(email, "@")[0]
	}
	if utf8.RuneCountInString(owner) > PersonNameMax {
		owner = string([]rune(owner)[:PersonNameMax])
	}

	user, err := s.repo.UpsertAppleUser(ctx, email, owner)
	if err != nil {
		return SessionDTO{}, err
	}
	return s.issueSession(ctx, user)
}

func (s *Service) Refresh(ctx context.Context, refreshToken string) (SessionDTO, error) {
	trimmed := strings.TrimSpace(refreshToken)
	if trimmed == "" {
		return SessionDTO{}, &ValidationError{Message: "Token de actualización requerido."}
	}

	newRefreshToken, err := GenerateOpaqueToken()
	if err != nil {
		return SessionDTO{}, err
	}
	newExpiresAt := time.Now().UTC().Add(s.tokens.RefreshTTL())

	user, err := s.repo.RotateRefreshToken(ctx, HashToken(trimmed), HashToken(newRefreshToken), newExpiresAt)
	if err != nil {
		return SessionDTO{}, err
	}

	accessToken, expiresAt, err := s.tokens.SignAccessToken(user.ID, user.Email)
	if err != nil {
		return SessionDTO{}, err
	}
	return SessionDTO{
		AccessToken:  accessToken,
		RefreshToken: newRefreshToken,
		ExpiresAt:    expiresAt.UnixMilli(),
		User:         user,
	}, nil
}

func (s *Service) Logout(ctx context.Context, refreshToken string, userID string) error {
	trimmed := strings.TrimSpace(refreshToken)
	if trimmed != "" {
		return s.repo.RevokeRefreshToken(ctx, HashToken(trimmed))
	}
	if userID != "" {
		return s.repo.RevokeAllUserRefreshTokens(ctx, userID)
	}
	return nil
}

func (s *Service) Me(ctx context.Context, userID string) (UserDTO, error) {
	return s.repo.FindUserByID(ctx, userID)
}

func (s *Service) DeleteAccount(ctx context.Context, userID string) error {
	return s.repo.DeleteUser(ctx, userID)
}

func (s *Service) ForgotPassword(ctx context.Context, rawEmail string) error {
	email := strings.ToLower(strings.TrimSpace(rawEmail))
	if !emailPattern.MatchString(email) {
		return &ValidationError{Message: "Escribe un correo electrónico válido."}
	}

	user, _, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil
		}
		s.logger.Error("forgot password lookup failed", "error", err)
		return nil
	}

	rawToken, err := GenerateOpaqueToken()
	if err != nil {
		s.logger.Error("forgot password token generation failed", "error", err)
		return nil
	}
	if err := s.repo.InsertPasswordReset(ctx, user.ID, HashToken(rawToken), time.Now().UTC().Add(30*time.Minute)); err != nil {
		s.logger.Error("forgot password insert failed", "error", err)
		return nil
	}
	if s.logResetTokens {
		s.logger.Info("dev password reset token issued", "email", email, "token", rawToken)
	}
	return nil
}

func (s *Service) ResetPassword(ctx context.Context, input ResetPasswordInput) error {
	if strings.TrimSpace(input.Token) == "" {
		return &ValidationError{Message: "Token inválido o contraseña muy corta."}
	}
	if err := validatePassword(input.NewPassword); err != nil {
		return &ValidationError{Message: "Token inválido o contraseña muy corta."}
	}

	hash, err := HashPassword(input.NewPassword)
	if err != nil {
		return err
	}
	return s.repo.ConsumePasswordReset(ctx, HashToken(input.Token), hash)
}

func (s *Service) issueSession(ctx context.Context, user UserDTO) (SessionDTO, error) {
	accessToken, expiresAt, err := s.tokens.SignAccessToken(user.ID, user.Email)
	if err != nil {
		return SessionDTO{}, err
	}
	refreshToken, err := GenerateOpaqueToken()
	if err != nil {
		return SessionDTO{}, err
	}
	if err := s.repo.InsertRefreshToken(
		ctx,
		user.ID,
		HashToken(refreshToken),
		time.Now().UTC().Add(s.tokens.RefreshTTL()),
	); err != nil {
		return SessionDTO{}, err
	}
	return SessionDTO{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		ExpiresAt:    expiresAt.UnixMilli(),
		User:         user,
	}, nil
}

func validatePassword(password string) error {
	if len(password) < PasswordMinLen {
		return &ValidationError{Message: "La contraseña debe tener al menos 8 caracteres."}
	}
	if len(password) > PasswordMaxBytes {
		return &ValidationError{Message: "La contraseña no puede superar 72 caracteres."}
	}
	return nil
}
