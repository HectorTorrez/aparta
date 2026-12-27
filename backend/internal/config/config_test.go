package config

import (
	"testing"
	"time"
)

func TestValidateDevelopmentAllowsDefaultSecret(t *testing.T) {
	cfg := Config{
		Env:             "development",
		Port:            "8080",
		DatabaseURL:     "postgres://localhost/aparta",
		JWTSecret:       defaultDevJWTSecret,
		AccessTokenTTL:  15 * time.Minute,
		RefreshTokenTTL: 24 * time.Hour,
	}
	if err := cfg.Validate(); err != nil {
		t.Fatalf("expected valid dev config, got: %v", err)
	}
}

func TestValidateProductionRejectsDefaultOrShortSecret(t *testing.T) {
	cfg := Config{
		Env:             "production",
		Port:            "8080",
		DatabaseURL:     "postgres://localhost/aparta",
		JWTSecret:       defaultDevJWTSecret,
		AccessTokenTTL:  15 * time.Minute,
		RefreshTokenTTL: 24 * time.Hour,
	}
	if err := cfg.Validate(); err == nil {
		t.Fatal("expected error for default secret in production")
	}

	cfg.JWTSecret = "short-secret"
	if err := cfg.Validate(); err == nil {
		t.Fatal("expected error for short secret in production")
	}

	cfg.JWTSecret = "a-very-strong-production-secret-at-least-32-bytes"
	if err := cfg.Validate(); err != nil {
		t.Fatalf("expected valid production config, got: %v", err)
	}
}

func TestProductionDefaultsAreClosed(t *testing.T) {
	t.Setenv("ENV", "production")
	t.Setenv("JWT_SECRET", "a-very-strong-production-secret-at-least-32-bytes")
	t.Setenv("WEB_APP_URL", "https://aparta.test/")
	cfg := Load()
	if len(cfg.AllowedOrigins) != 0 || cfg.SeedDemo {
		t.Fatalf("expected no origins and no demo data, got %v %v", cfg.AllowedOrigins, cfg.SeedDemo)
	}
	if cfg.PasswordResetURL != "https://aparta.test/reset-password" {
		t.Fatalf("unexpected reset url %s", cfg.PasswordResetURL)
	}
	if err := cfg.Validate(); err == nil {
		t.Fatal("expected the development database to be rejected")
	}
	t.Setenv("DATABASE_URL", "postgres://db/aparta")
	if err := Load().Validate(); err != nil {
		t.Fatalf("expected a valid config, got %v", err)
	}
	t.Setenv("TRUSTED_PROXIES", "basura")
	if err := Load().Validate(); err == nil {
		t.Fatal("expected invalid proxies to be rejected")
	}
}
