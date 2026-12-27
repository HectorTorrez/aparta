package auth

import "errors"

const (
	EmailMax         = 254
	PersonNameMax    = 80
	StoreNameMax     = 80
	PasswordMinLen   = 8
	PasswordMaxBytes = 72
)

var (
	ErrEmailTaken         = errors.New("email already registered")
	ErrInvalidCredentials = errors.New("invalid credentials")
	ErrUnauthorized       = errors.New("unauthorized")
	ErrNotFound           = errors.New("not found")
	ErrInvalidResetToken  = errors.New("invalid or expired reset token")
	ErrAppleVerification  = errors.New("apple verification failed")
)

type ValidationError struct {
	Message string
}

func (e *ValidationError) Error() string {
	return e.Message
}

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

type RegisterInput struct {
	Owner     string `json:"owner"`
	StoreName string `json:"storeName"`
	Email     string `json:"email"`
	Password  string `json:"password"`
}

type LoginInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AppleLoginInput struct {
	IdentityToken     string `json:"identityToken"`
	AuthorizationCode string `json:"authorizationCode,omitempty"`
	Nonce             string `json:"nonce,omitempty"`
	Email             string `json:"email"`
	FullName          string `json:"fullName"`
}

type ResetPasswordInput struct {
	Token       string `json:"token"`
	NewPassword string `json:"newPassword"`
}
