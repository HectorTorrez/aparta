package auth

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"encoding/pem"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type recordingAppleTokens struct {
	exchanged []string
	revoked   []string
	revokeErr error
}

func (r *recordingAppleTokens) ExchangeCode(_ context.Context, code string) (string, error) {
	r.exchanged = append(r.exchanged, code)
	return "apple-refresh-" + code, nil
}

func (r *recordingAppleTokens) RevokeRefreshToken(_ context.Context, token string) error {
	r.revoked = append(r.revoked, token)
	return r.revokeErr
}

type recordingMailer struct {
	to    string
	link  string
	calls int
}

func (m *recordingMailer) SendPasswordReset(_ context.Context, to, link string) error {
	m.to = to
	m.link = link
	m.calls++
	return nil
}

func appleService(repo *memoryRepo, apple *recordingAppleTokens) *Service {
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	verifier := fakeAppleVerifier{claims: &AppleClaims{
		Email:            "apple-user@privaterelay.appleid.com",
		RegisteredClaims: jwt.RegisteredClaims{Subject: "apple-sub"},
	}}
	return NewService(repo, tokens, verifier, nil, false).WithAppleTokens(apple)
}

func TestAppleAccountDeletionRevokesAppleToken(t *testing.T) {
	repo := newMemoryRepo()
	apple := &recordingAppleTokens{}
	svc := appleService(repo, apple)

	session, err := svc.AppleLogin(context.Background(), AppleLoginInput{
		IdentityToken:     "valid",
		AuthorizationCode: "code-123",
	})
	if err != nil {
		t.Fatalf("apple login: %v", err)
	}
	if len(apple.exchanged) != 1 || apple.exchanged[0] != "code-123" {
		t.Fatalf("expected authorization code exchange, got %v", apple.exchanged)
	}

	if err := svc.DeleteAccount(context.Background(), session.User.ID); err != nil {
		t.Fatalf("delete account: %v", err)
	}
	if len(apple.revoked) != 1 || apple.revoked[0] != "apple-refresh-code-123" {
		t.Fatalf("expected apple refresh token revocation, got %v", apple.revoked)
	}
}

func TestAccountDeletionSucceedsWhenAppleRevocationFails(t *testing.T) {
	repo := newMemoryRepo()
	apple := &recordingAppleTokens{revokeErr: errors.New("apple down")}
	svc := appleService(repo, apple)

	session, err := svc.AppleLogin(context.Background(), AppleLoginInput{IdentityToken: "valid", AuthorizationCode: "c"})
	if err != nil {
		t.Fatalf("apple login: %v", err)
	}
	if err := svc.DeleteAccount(context.Background(), session.User.ID); err != nil {
		t.Fatalf("delete account must not fail on revocation error: %v", err)
	}
	if _, err := repo.FindUserByID(context.Background(), session.User.ID); !errors.Is(err, ErrNotFound) {
		t.Fatalf("expected user deleted, got %v", err)
	}
}

func TestForgotPasswordEmailsResetLink(t *testing.T) {
	repo := newMemoryRepo()
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	mailer := &recordingMailer{}
	svc := NewService(repo, tokens, fakeAppleVerifier{}, nil, false).
		WithPasswordResetMailer(mailer, "https://app.aparta.test/reset-password")

	if _, err := svc.Register(context.Background(), RegisterInput{
		Owner: "Valeria", StoreName: "Mi Tiendita", Email: "reset@aparta.sv", Password: "Aparta2026!",
	}); err != nil {
		t.Fatalf("register: %v", err)
	}
	if err := svc.ForgotPassword(context.Background(), "reset@aparta.sv"); err != nil {
		t.Fatalf("forgot password: %v", err)
	}
	svc.Wait()
	if mailer.calls != 1 || mailer.to != "reset@aparta.sv" {
		t.Fatalf("expected one reset email, got %+v", mailer)
	}
	parsed, err := url.Parse(mailer.link)
	if err != nil || !strings.HasPrefix(mailer.link, "https://app.aparta.test/reset-password?token=") {
		t.Fatalf("unexpected reset link: %s", mailer.link)
	}
	if err := svc.ResetPassword(context.Background(), ResetPasswordInput{
		Token: parsed.Query().Get("token"), NewPassword: "NuevaClave2026!",
	}); err != nil {
		t.Fatalf("reset password with emailed token: %v", err)
	}

	if err := svc.ForgotPassword(context.Background(), "nadie@aparta.sv"); err != nil {
		t.Fatalf("unknown email must not leak: %v", err)
	}
	svc.Wait()
	if mailer.calls != 1 {
		t.Fatal("unknown email must not send mail")
	}
}

func TestForgotPasswordReportsUnavailableWithoutMailer(t *testing.T) {
	repo := newMemoryRepo()
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	svc := NewService(repo, tokens, fakeAppleVerifier{}, nil, false)
	h := NewHandler(svc, tokens, nil, nil)
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/auth/forgot-password", strings.NewReader(`{"email":"a@aparta.sv"}`)))
	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 without mailer, got %d", rec.Code)
	}
}

func TestAppleRESTClientExchangesAndRevokes(t *testing.T) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatalf("generate key: %v", err)
	}
	der, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		t.Fatalf("marshal key: %v", err)
	}
	pemText := string(pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: der}))

	var revokedToken string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if err := r.ParseForm(); err != nil {
			t.Errorf("parse form: %v", err)
		}
		secret := r.PostForm.Get("client_secret")
		parsed, err := jwt.Parse(secret, func(*jwt.Token) (any, error) { return &key.PublicKey, nil })
		if err != nil || !parsed.Valid || parsed.Header["kid"] != "KEY123" {
			t.Errorf("invalid client secret: %v", err)
		}
		if r.PostForm.Get("client_id") != "com.aparta.app" {
			t.Errorf("unexpected client_id %q", r.PostForm.Get("client_id"))
		}
		switch r.URL.Path {
		case "/token":
			_, _ = w.Write([]byte(`{"refresh_token":"rt-1"}`))
		case "/revoke":
			revokedToken = r.PostForm.Get("token")
			w.WriteHeader(http.StatusOK)
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer server.Close()

	client, err := NewAppleRESTClientWithURLs(AppleCredentials{
		TeamID: "TEAM123", KeyID: "KEY123", ClientID: "com.aparta.app", PrivateKeyPEM: pemText,
	}, server.URL+"/token", server.URL+"/revoke", server.Client())
	if err != nil {
		t.Fatalf("new client: %v", err)
	}
	refresh, err := client.ExchangeCode(context.Background(), "code")
	if err != nil || refresh != "rt-1" {
		t.Fatalf("exchange: %q %v", refresh, err)
	}
	if err := client.RevokeRefreshToken(context.Background(), refresh); err != nil {
		t.Fatalf("revoke: %v", err)
	}
	if revokedToken != "rt-1" {
		t.Fatalf("expected rt-1 revoked, got %q", revokedToken)
	}
}

func TestLoginLimitsAttemptsPerAccount(t *testing.T) {
	tokens := NewTokenManager("test-secret", 15*time.Minute, 24*time.Hour)
	svc := NewService(newMemoryRepo(), tokens, fakeAppleVerifier{}, nil, false)
	mux := http.NewServeMux()
	NewHandler(svc, tokens, nil, nil).RegisterRoutes(mux)
	last := 0
	for range 25 {
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/auth/login", strings.NewReader(`{"email":"a@aparta.sv","password":""}`)))
		last = rec.Code
	}
	if last != http.StatusTooManyRequests {
		t.Fatalf("expected 429 after many attempts, got %d", last)
	}
}
