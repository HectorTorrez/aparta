package httpx

import (
	"compress/gzip"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRealIPIgnoresSpoofedForwardedFor(t *testing.T) {
	trusted, err := ParseTrustedProxies(DefaultTrustedProxies)
	if err != nil {
		t.Fatal(err)
	}
	for _, tc := range []struct{ remote, forwarded, want string }{
		{"203.0.113.9:1", "1.1.1.1", "203.0.113.9"},
		{"10.0.0.2:1", "203.0.113.9", "203.0.113.9"},
		{"10.0.0.2:1", "1.1.1.1, 203.0.113.9", "203.0.113.9"},
		{"10.0.0.2:1", "1.1.1.1, 203.0.113.9, 10.0.0.3", "203.0.113.9"},
		{"10.0.0.2:1", "", "10.0.0.2"},
		{"10.0.0.2:1", "basura", "10.0.0.2"},
		{"[::1]:1", "2001:db8::1", "2001:db8::1"},
	} {
		var got string
		handler := RealIP(trusted)(http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) { got = ClientIP(r) }))
		req := httptest.NewRequest(http.MethodGet, "/", nil)
		req.RemoteAddr = tc.remote
		if tc.forwarded != "" {
			req.Header.Set("X-Forwarded-For", tc.forwarded)
		}
		handler.ServeHTTP(httptest.NewRecorder(), req)
		if got != tc.want {
			t.Errorf("%s via %q: got %s, want %s", tc.remote, tc.forwarded, got, tc.want)
		}
	}
	if _, err := ParseTrustedProxies([]string{"nope"}); err == nil {
		t.Fatal("expected an invalid proxy to be rejected")
	}
	if rateLimitKey("2001:db8::1") != rateLimitKey("2001:db8::ffff") {
		t.Fatal("expected one IPv6 network to share a limit")
	}
}

func TestCompressOnlyLargeJSON(t *testing.T) {
	serve := func(body string, status int) *httptest.ResponseRecorder {
		handler := Compress()(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
			WriteJSON(w, status, map[string]string{"v": body})
		}))
		req := httptest.NewRequest(http.MethodGet, "/store", nil)
		req.Header.Set("Accept-Encoding", "gzip")
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		return rec
	}
	large := serve(strings.Repeat("a", 5000), http.StatusOK)
	if large.Header().Get("Content-Encoding") != "gzip" || large.Body.Len() > 1000 {
		t.Fatalf("expected gzip, got %d bytes", large.Body.Len())
	}
	reader, err := gzip.NewReader(large.Body)
	if err != nil {
		t.Fatal(err)
	}
	if text, err := io.ReadAll(reader); err != nil || !strings.Contains(string(text), "aaaa") {
		t.Fatalf("invalid gzip body: %v", err)
	}
	small := serve("a", http.StatusConflict)
	if small.Header().Get("Content-Encoding") != "" || small.Code != http.StatusConflict {
		t.Fatalf("unexpected small response: %d %q", small.Code, small.Header().Get("Content-Encoding"))
	}
}

func TestLogsHidePublicTokens(t *testing.T) {
	if got := loggablePath("/public/apartados/secreto"); strings.Contains(got, "secreto") {
		t.Fatalf("token leaked: %s", got)
	}
}
