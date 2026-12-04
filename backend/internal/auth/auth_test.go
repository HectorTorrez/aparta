package auth

import (
	"testing"
	"time"
)

func TestTokenSignAndVerify(t *testing.T) {
	manager := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	token, expiresAt, err := manager.SignAccessToken("user-1", "valeria@aurora.sv")
	if err != nil {
		t.Fatalf("sign token: %v", err)
	}
	if expiresAt.Before(time.Now()) {
		t.Fatal("expected future expiration")
	}
	claims, err := manager.VerifyAccessToken(token)
	if err != nil {
		t.Fatalf("verify token: %v", err)
	}
	if claims.UserID != "user-1" || claims.Email != "valeria@aurora.sv" {
		t.Fatalf("unexpected claims: %+v", claims)
	}
}

func TestPasswordHashAndCheck(t *testing.T) {
	hash, err := HashPassword("Aparta2026!")
	if err != nil {
		t.Fatalf("hash password: %v", err)
	}
	if !CheckPassword(hash, "Aparta2026!") {
		t.Fatal("expected password match")
	}
	if CheckPassword(hash, "wrong-password") {
		t.Fatal("expected password mismatch")
	}
}

func TestOpaqueTokenHashing(t *testing.T) {
	a, err := GenerateOpaqueToken()
	if err != nil {
		t.Fatalf("generate token: %v", err)
	}
	b, err := GenerateOpaqueToken()
	if err != nil {
		t.Fatalf("generate second token: %v", err)
	}
	if a == b {
		t.Fatal("expected distinct tokens")
	}
	if HashToken(a) != HashToken(a) {
		t.Fatal("expected deterministic hash")
	}
}
