package config

import (
	"errors"
	"fmt"
	"os"
	"strings"
	"time"
)

const defaultDevJWTSecret = "aparta-dev-jwt-secret-change-in-production"

type Config struct {
	Env             string
	Port            string
	DatabaseURL     string
	JWTSecret       string
	AccessTokenTTL  time.Duration
	RefreshTokenTTL time.Duration
	AllowedOrigins  []string
	AppleClientIDs  []string
	UploadDir       string
	PublicBaseURL   string
	SeedDemo        bool
}

func Load() Config {
	env := strings.ToLower(envOr("ENV", envOr("APP_ENV", "development")))
	defaultSeed := "true"
	if env == "production" {
		defaultSeed = "false"
	}

	rawOrigins := envOr("ALLOWED_ORIGINS", envOr("ALLOWED_ORIGIN", "*"))

	return Config{
		Env:             env,
		Port:            envOr("PORT", "8080"),
		DatabaseURL:     envOr("DATABASE_URL", "postgres://aparta:aparta_dev_password@localhost:5432/aparta?sslmode=disable"),
		JWTSecret:       envOr("JWT_SECRET", defaultDevJWTSecret),
		AccessTokenTTL:  durationOr("ACCESS_TOKEN_TTL", 15*time.Minute),
		RefreshTokenTTL: durationOr("REFRESH_TOKEN_TTL", 30*24*time.Hour),
		AllowedOrigins:  splitCSV(rawOrigins),
		AppleClientIDs:  splitCSV(envOr("APPLE_CLIENT_IDS", "com.aparta.app,host.exp.Exponent")),
		UploadDir:       envOr("UPLOAD_DIR", "./uploads"),
		PublicBaseURL:   strings.TrimRight(envOr("PUBLIC_BASE_URL", ""), "/"),
		SeedDemo:        strings.EqualFold(envOr("SEED_DEMO", defaultSeed), "true"),
	}
}

func (c Config) IsProduction() bool {
	return strings.EqualFold(c.Env, "production")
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
	if c.IsProduction() {
		if c.UsingDefaultSecret() || len(c.JWTSecret) < 32 {
			return fmt.Errorf("JWT_SECRET must be set to a strong secret (>= 32 chars) in production")
		}
	}
	return nil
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
