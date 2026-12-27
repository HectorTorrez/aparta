package auth

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type memoryRepo struct {
	usersByEmail map[string]struct {
		user UserDTO
		hash *string
	}
	usersByID map[string]UserDTO
	refresh   map[string]struct {
		userID    string
		expiresAt time.Time
		revoked   bool
	}
	resets map[string]struct {
		userID    string
		expiresAt time.Time
		used      bool
	}
	appleTokens map[string]string
}

func newMemoryRepo() *memoryRepo {
	return &memoryRepo{
		usersByEmail: map[string]struct {
			user UserDTO
			hash *string
		}{},
		usersByID: map[string]UserDTO{},
		refresh: map[string]struct {
			userID    string
			expiresAt time.Time
			revoked   bool
		}{},
		resets: map[string]struct {
			userID    string
			expiresAt time.Time
			used      bool
		}{},
		appleTokens: map[string]string{},
	}
}

func (m *memoryRepo) SetAppleRefreshToken(_ context.Context, userID, refreshToken string) error {
	m.appleTokens[userID] = refreshToken
	return nil
}

func (m *memoryRepo) FindAppleRefreshToken(_ context.Context, userID string) (string, error) {
	if _, ok := m.usersByID[userID]; !ok {
		return "", ErrNotFound
	}
	return m.appleTokens[userID], nil
}

func (m *memoryRepo) Ping(context.Context) error { return nil }

func (m *memoryRepo) CreateUser(_ context.Context, email, passwordHash, owner, storeName, provider string) (UserDTO, error) {
	if _, exists := m.usersByEmail[email]; exists {
		return UserDTO{}, ErrEmailTaken
	}
	u := UserDTO{
		ID:        "user-" + email,
		Email:     email,
		Owner:     owner,
		StoreName: storeName,
		Provider:  provider,
	}
	h := passwordHash
	m.usersByEmail[email] = struct {
		user UserDTO
		hash *string
	}{user: u, hash: &h}
	m.usersByID[u.ID] = u
	return u, nil
}

func (m *memoryRepo) FindUserByEmail(_ context.Context, email string) (UserDTO, *string, error) {
	rec, ok := m.usersByEmail[email]
	if !ok {
		return UserDTO{}, nil, ErrNotFound
	}
	return rec.user, rec.hash, nil
}

func (m *memoryRepo) FindUserByID(_ context.Context, userID string) (UserDTO, error) {
	u, ok := m.usersByID[userID]
	if !ok {
		return UserDTO{}, ErrNotFound
	}
	return u, nil
}

func (m *memoryRepo) UpsertAppleUser(_ context.Context, _, email, owner string) (UserDTO, error) {
	if rec, ok := m.usersByEmail[email]; ok {
		return rec.user, nil
	}
	u := UserDTO{
		ID:        "apple-" + email,
		Email:     email,
		Owner:     owner,
		StoreName: "Mi tiendita",
		Provider:  "apple",
	}
	m.usersByEmail[email] = struct {
		user UserDTO
		hash *string
	}{user: u}
	m.usersByID[u.ID] = u
	return u, nil
}

func (m *memoryRepo) InsertRefreshToken(_ context.Context, userID, tokenHash string, expiresAt time.Time) error {
	m.refresh[tokenHash] = struct {
		userID    string
		expiresAt time.Time
		revoked   bool
	}{userID: userID, expiresAt: expiresAt}
	return nil
}

func (m *memoryRepo) RotateRefreshToken(_ context.Context, oldTokenHash, newTokenHash string, newExpiresAt time.Time) (UserDTO, error) {
	rec, ok := m.refresh[oldTokenHash]
	if !ok || rec.revoked || time.Now().After(rec.expiresAt) {
		return UserDTO{}, ErrUnauthorized
	}
	rec.revoked = true
	m.refresh[oldTokenHash] = rec
	m.refresh[newTokenHash] = struct {
		userID    string
		expiresAt time.Time
		revoked   bool
	}{userID: rec.userID, expiresAt: newExpiresAt}
	return m.usersByID[rec.userID], nil
}

func (m *memoryRepo) RevokeRefreshToken(_ context.Context, tokenHash string) error {
	if rec, ok := m.refresh[tokenHash]; ok {
		rec.revoked = true
		m.refresh[tokenHash] = rec
	}
	return nil
}

func (m *memoryRepo) RevokeAllUserRefreshTokens(_ context.Context, userID string) error {
	for k, rec := range m.refresh {
		if rec.userID == userID {
			rec.revoked = true
			m.refresh[k] = rec
		}
	}
	return nil
}

func (m *memoryRepo) InsertPasswordReset(_ context.Context, userID, tokenHash string, expiresAt time.Time) error {
	m.resets[tokenHash] = struct {
		userID    string
		expiresAt time.Time
		used      bool
	}{userID: userID, expiresAt: expiresAt}
	return nil
}

func (m *memoryRepo) ConsumePasswordReset(_ context.Context, tokenHash, newPasswordHash string) error {
	rec, ok := m.resets[tokenHash]
	if !ok || rec.used || time.Now().After(rec.expiresAt) {
		return ErrInvalidResetToken
	}
	rec.used = true
	m.resets[tokenHash] = rec
	u := m.usersByID[rec.userID]
	h := newPasswordHash
	m.usersByEmail[u.Email] = struct {
		user UserDTO
		hash *string
	}{user: u, hash: &h}
	_ = m.RevokeAllUserRefreshTokens(context.Background(), rec.userID)
	return nil
}

func (m *memoryRepo) DeleteUser(_ context.Context, userID string) error {
	u, ok := m.usersByID[userID]
	if !ok {
		return ErrNotFound
	}
	delete(m.usersByID, userID)
	delete(m.usersByEmail, u.Email)
	for token, rec := range m.refresh {
		if rec.userID == userID {
			delete(m.refresh, token)
		}
	}
	for token, rec := range m.resets {
		if rec.userID == userID {
			delete(m.resets, token)
		}
	}
	return nil
}

type fakeAppleVerifier struct {
	claims *AppleClaims
	err    error
}

func (f fakeAppleVerifier) Verify(context.Context, string) (*AppleClaims, error) {
	return f.claims, f.err
}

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

func TestRegisterLoginRefreshAndMeFlow(t *testing.T) {
	repo := newMemoryRepo()
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	svc := NewService(repo, tokens, fakeAppleVerifier{}, nil, false)
	h := NewHandler(svc, tokens, nil, nil)
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	regBody, _ := json.Marshal(RegisterInput{
		Owner:     "Valeria",
		StoreName: "Mi Tiendita",
		Email:     "valeria@aparta.sv",
		Password:  "Aparta2026!",
	})
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/auth/register", bytes.NewReader(regBody)))
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 register, got %d: %s", rec.Code, rec.Body.String())
	}

	var session SessionDTO
	if err := json.Unmarshal(rec.Body.Bytes(), &session); err != nil {
		t.Fatalf("decode session: %v", err)
	}

	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/auth/register", bytes.NewReader(regBody)))
	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 duplicate register, got %d", rec.Code)
	}

	meReq := httptest.NewRequest(http.MethodGet, "/auth/me", nil)
	meReq.Header.Set("Authorization", "Bearer "+session.AccessToken)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, meReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 /auth/me, got %d", rec.Code)
	}

	refreshBody, _ := json.Marshal(map[string]string{"refreshToken": session.RefreshToken})
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/auth/refresh", bytes.NewReader(refreshBody)))
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 /auth/refresh, got %d", rec.Code)
	}

	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/auth/refresh", bytes.NewReader(refreshBody)))
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 replaying rotated refresh token, got %d", rec.Code)
	}
}

func TestRegisterRejectsPasswordOver72Bytes(t *testing.T) {
	repo := newMemoryRepo()
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	svc := NewService(repo, tokens, fakeAppleVerifier{}, nil, false)

	_, err := svc.Register(context.Background(), RegisterInput{
		Owner:     "Valeria",
		StoreName: "Mi Tiendita",
		Email:     "longpass@aparta.sv",
		Password:  strings.Repeat("a", 73),
	})
	if err == nil {
		t.Fatal("expected validation error for password > 72 bytes")
	}
}

func TestAppleLoginIgnoresUntrustedBodyEmail(t *testing.T) {
	repo := newMemoryRepo()
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	apple := fakeAppleVerifier{
		claims: &AppleClaims{
			Email: "",
			RegisteredClaims: jwt.RegisteredClaims{
				Subject: "apple-user-xyz",
			},
		},
	}
	svc := NewService(repo, tokens, apple, nil, false)

	session, err := svc.AppleLogin(context.Background(), AppleLoginInput{
		IdentityToken: "valid-token",
		Email:         "victim@aparta.sv",
		FullName:      "Attacker",
	})
	if err != nil {
		t.Fatalf("apple login: %v", err)
	}
	if session.User.Email == "victim@aparta.sv" {
		t.Fatal("apple login must not trust unverified body.Email")
	}
	if session.User.Email != "apple-user-xyz@appleid.aparta.local" {
		t.Fatalf("unexpected fallback email: %s", session.User.Email)
	}
}

func TestDeleteAccountFlow(t *testing.T) {
	repo := newMemoryRepo()
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	svc := NewService(repo, tokens, fakeAppleVerifier{}, nil, false)
	h := NewHandler(svc, tokens, nil, nil)
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodDelete, "/auth/account", nil))
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without auth, got %d", rec.Code)
	}

	regBody, _ := json.Marshal(RegisterInput{
		Owner:     "Valeria",
		StoreName: "Mi Tiendita",
		Email:     "delete-me@aparta.sv",
		Password:  "Aparta2026!",
	})
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/auth/register", bytes.NewReader(regBody)))
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 register, got %d", rec.Code)
	}
	var session SessionDTO
	if err := json.Unmarshal(rec.Body.Bytes(), &session); err != nil {
		t.Fatalf("decode session: %v", err)
	}

	delReq := httptest.NewRequest(http.MethodDelete, "/auth/account", nil)
	delReq.Header.Set("Authorization", "Bearer "+session.AccessToken)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, delReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 DELETE /auth/account, got %d: %s", rec.Code, rec.Body.String())
	}

	meReq := httptest.NewRequest(http.MethodGet, "/auth/me", nil)
	meReq.Header.Set("Authorization", "Bearer "+session.AccessToken)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, meReq)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 /auth/me after deletion, got %d", rec.Code)
	}
}
