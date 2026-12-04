package config

import (
	"os"
	"strings"
	"time"
)

type Config struct {
	Port            string
	DatabaseURL     string
	JWTSecret       string
	AccessTokenTTL  time.Duration
	RefreshTokenTTL time.Duration
	AllowedOrigin   string
	AppleClientIDs  []string
	SeedDemo        bool
}

func Load() Config {
	rawAppleIDs := envOr("APPLE_CLIENT_IDS", "com.aparta.app,host.exp.Exponent")
	var appleIDs []string
	for _, part := range strings.Split(rawAppleIDs, ",") {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			appleIDs = append(appleIDs, trimmed)
		}
	}
	return Config{
		Port:            envOr("PORT", "8080"),
		DatabaseURL:     envOr("DATABASE_URL", "postgres://aparta:aparta_dev_password@localhost:5432/aparta?sslmode=disable"),
		JWTSecret:       envOr("JWT_SECRET", "aparta-dev-jwt-secret-change-in-production"),
		AccessTokenTTL:  15 * time.Minute,
		RefreshTokenTTL: 30 * 24 * time.Hour,
		AllowedOrigin:   envOr("ALLOWED_ORIGIN", "*"),
		AppleClientIDs:  appleIDs,
		SeedDemo:        envOr("SEED_DEMO", "true") != "false",
	}
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
