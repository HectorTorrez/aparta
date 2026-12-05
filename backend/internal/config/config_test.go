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
