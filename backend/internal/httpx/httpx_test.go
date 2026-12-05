package httpx

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

type stubVerifier struct {
	principal Principal
	err       error
}

func (s stubVerifier) VerifyPrincipal(string) (Principal, error) {
	return s.principal, s.err
}

func TestDecodeJSONRejectsTrailingData(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/", strings.NewReader(`{"a":1}{"b":2}`))
	rec := httptest.NewRecorder()
	var body struct {
		A int `json:"a"`
	}
	err := DecodeJSON(rec, req, DefaultMaxBodyBytes, &body)
	if !errors.Is(err, ErrTrailingData) {
		t.Fatalf("expected ErrTrailingData, got %v", err)
	}
}

func TestDecodeOptionalJSONHandlesEmptyBody(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/", strings.NewReader(""))
	rec := httptest.NewRecorder()
	var body struct {
		Date string `json:"date"`
	}
	if err := DecodeOptionalJSON(rec, req, DefaultMaxBodyBytes, &body); err != nil {
		t.Fatalf("expected nil error for empty body, got %v", err)
	}
}

func TestRequireAuthMiddleware(t *testing.T) {
	mw := RequireAuth(stubVerifier{principal: Principal{UserID: "u1", Email: "a@b.sv"}}, "No autorizado.")
	handler := mw(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p, ok := PrincipalFromContext(r.Context())
		if !ok || p.UserID != "u1" {
			t.Fatalf("missing principal in context")
		}
		w.WriteHeader(http.StatusOK)
	}))

	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/", nil))
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without header, got %d", rec.Code)
	}

	req := httptest.NewRequest(http.MethodGet, "/", nil)
	req.Header.Set("Authorization", "Bearer valid-token")
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 with bearer token, got %d", rec.Code)
	}
}

func TestRecoverMiddlewareCatchesPanic(t *testing.T) {
	handler := Recover(nil)(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {
		panic("boom")
	}))
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/", nil))
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 on panic, got %d", rec.Code)
	}
}

func TestCORSMiddlewareSpecificOrigins(t *testing.T) {
	handler := CORS([]string{"https://app.aparta.sv"})(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))

	req := httptest.NewRequest(http.MethodGet, "/", nil)
	req.Header.Set("Origin", "https://app.aparta.sv")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "https://app.aparta.sv" {
		t.Fatalf("expected allowed origin, got %q", got)
	}

	req2 := httptest.NewRequest(http.MethodGet, "/", nil)
	req2.Header.Set("Origin", "https://evil.example")
	rec2 := httptest.NewRecorder()
	handler.ServeHTTP(rec2, req2)
	if got := rec2.Header().Get("Access-Control-Allow-Origin"); got != "" {
		t.Fatalf("expected no ACAO for disallowed origin, got %q", got)
	}
}

func TestRateLimiterEnforcesBurst(t *testing.T) {
	limiter := NewRateLimiter(60, 2)
	now := time.Now()
	if !limiter.Allow("1.2.3.4", now) {
		t.Fatal("first request should pass")
	}
	if !limiter.Allow("1.2.3.4", now) {
		t.Fatal("second request should pass")
	}
	if limiter.Allow("1.2.3.4", now) {
		t.Fatal("third request at same instant should be rate limited")
	}
	if !limiter.Allow("1.2.3.4", now.Add(2*time.Second)) {
		t.Fatal("request after refill should pass")
	}
}
