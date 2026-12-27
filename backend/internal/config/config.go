package config

import (
	"errors"
	"fmt"
	"net/netip"
	"os"
	"strings"
	"time"

	"aparta/backend/internal/httpx"
)

const (
	defaultDevJWTSecret   = "aparta-dev-jwt-secret-change-in-production"
	defaultDevDatabaseURL = "postgres://aparta:aparta_dev_password@localhost:5432/aparta?sslmode=disable"
	noTrustedProxies      = "none"
)

type Config struct {
	Env                string
	Port               string
	DatabaseURL        string
	JWTSecret          string
	AccessTokenTTL     time.Duration
	RefreshTokenTTL    time.Duration
	AllowedOrigins     []string
	TrustedProxies     []netip.Prefix
	TrustedProxiesErr  error
	AppleClientIDs     []string
	UploadDir          string
	PublicBaseURL      string
	SeedDemo           bool
	AppleTeamID        string
	AppleKeyID         string
	ApplePrivateKey    string
	AppleTokenClientID string
	ResendAPIKey       string
	MailFrom           string
	PasswordResetURL   string
	WebAppURL          string
	WompiClientID      string
	WompiClientSecret  string
}

func Load() Config {
	env := strings.ToLower(envOr("ENV", envOr("APP_ENV", "development")))
	defaultSeed := "true"
	defaultOrigins := "*"
	if env == "production" {
		defaultSeed = "false"
		defaultOrigins = ""
	}
	webAppURL := strings.TrimRight(envOr("WEB_APP_URL", ""), "/")
	defaultResetURL := "aparta://reset-password"
	if webAppURL != "" {
		defaultResetURL = webAppURL + "/reset-password"
	}

	rawOrigins := envOr("ALLOWED_ORIGINS", envOr("ALLOWED_ORIGIN", defaultOrigins))

	appleClientIDs := splitCSV(envOr("APPLE_CLIENT_IDS", "com.aparta.app,host.exp.Exponent"))
	defaultAppleTokenClientID := ""
	if len(appleClientIDs) > 0 {
		defaultAppleTokenClientID = appleClientIDs[0]
	}

	trustedProxies, trustedProxiesErr := trustedProxiesFrom(envOr("TRUSTED_PROXIES", ""))

	return Config{
		TrustedProxies:     trustedProxies,
		TrustedProxiesErr:  trustedProxiesErr,
		Env:                env,
		Port:               envOr("PORT", "8080"),
		DatabaseURL:        envOr("DATABASE_URL", defaultDevDatabaseURL),
		JWTSecret:          envOr("JWT_SECRET", defaultDevJWTSecret),
		AccessTokenTTL:     durationOr("ACCESS_TOKEN_TTL", 15*time.Minute),
		RefreshTokenTTL:    durationOr("REFRESH_TOKEN_TTL", 30*24*time.Hour),
		AllowedOrigins:     splitCSV(rawOrigins),
		AppleClientIDs:     appleClientIDs,
		UploadDir:          envOr("UPLOAD_DIR", "./uploads"),
		PublicBaseURL:      strings.TrimRight(envOr("PUBLIC_BASE_URL", ""), "/"),
		SeedDemo:           strings.EqualFold(envOr("SEED_DEMO", defaultSeed), "true"),
		AppleTeamID:        envOr("APPLE_TEAM_ID", ""),
		AppleKeyID:         envOr("APPLE_KEY_ID", ""),
		ApplePrivateKey:    envOr("APPLE_PRIVATE_KEY", ""),
		AppleTokenClientID: envOr("APPLE_TOKEN_CLIENT_ID", defaultAppleTokenClientID),
		ResendAPIKey:       envOr("RESEND_API_KEY", ""),
		MailFrom:           envOr("MAIL_FROM", ""),
		PasswordResetURL:   envOr("PASSWORD_RESET_URL", defaultResetURL),
		WebAppURL:          webAppURL,
		WompiClientID:      envOr("WOMPI_CLIENT_ID", ""),
		WompiClientSecret:  envOr("WOMPI_CLIENT_SECRET", ""),
	}
}

func (c Config) IsProduction() bool {
	return strings.EqualFold(c.Env, "production")
}

func (c Config) AppleTokensConfigured() bool {
	return c.AppleTeamID != "" && c.AppleKeyID != "" && c.ApplePrivateKey != "" && c.AppleTokenClientID != ""
}

func (c Config) MailConfigured() bool {
	return c.ResendAPIKey != "" && c.MailFrom != ""
}

func (c Config) PaymentsConfigured() bool {
	return c.WompiClientID != "" && c.WompiClientSecret != "" && c.WebAppURL != "" && c.PublicBaseURL != ""
}

func (c Config) UsingDefaultSecret() bool {
	return c.JWTSecret == defaultDevJWTSecret
}

func (c Config) Validate() error {
	if strings.TrimSpace(c.Port) == "" {
		return errors.New("PORT must not be empty")
	}
	if strings.TrimSpace(c.DatabaseURL) == "" {
		return errors.New("DATABASE_URL must not be empty")
	}
	if c.AccessTokenTTL <= 0 || c.RefreshTokenTTL <= 0 {
		return errors.New("token TTLs must be positive")
	}
	if c.TrustedProxiesErr != nil {
		return fmt.Errorf("TRUSTED_PROXIES: %w", c.TrustedProxiesErr)
	}
	if c.IsProduction() {
		if c.DatabaseURL == defaultDevDatabaseURL {
			return errors.New("DATABASE_URL must be set in production")
		}
		if c.UsingDefaultSecret() || len(c.JWTSecret) < 32 {
			return fmt.Errorf("JWT_SECRET must be set to a strong secret (>= 32 chars) in production")
		}
	}
	return nil
}

func trustedProxiesFrom(raw string) ([]netip.Prefix, error) {
	if strings.EqualFold(raw, noTrustedProxies) {
		return nil, nil
	}
	values := splitCSV(raw)
	if len(values) == 0 {
		values = httpx.DefaultTrustedProxies
	}
	return httpx.ParseTrustedProxies(values)
}

func envOr(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func durationOr(key string, fallback time.Duration) time.Duration {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	parsed, err := time.ParseDuration(raw)
	if err != nil || parsed <= 0 {
		return fallback
	}
	return parsed
}

func splitCSV(raw string) []string {
	var out []string
	for _, part := range strings.Split(raw, ",") {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}
