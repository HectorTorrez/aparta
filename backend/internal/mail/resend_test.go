package mail

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestResendMailerSendsPasswordReset(t *testing.T) {
	var got struct {
		From    string   `json:"from"`
		To      []string `json:"to"`
		Subject string   `json:"subject"`
		Text    string   `json:"text"`
	}
	var auth string
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth = r.Header.Get("Authorization")
		if err := json.NewDecoder(r.Body).Decode(&got); err != nil {
			t.Errorf("decode body: %v", err)
		}
		_, _ = w.Write([]byte(`{"id":"email-1"}`))
	}))
	defer server.Close()

	mailer, err := NewResendMailerWithEndpoint("re_test", "Aparta <no-reply@aparta.test>", server.URL, server.Client())
	if err != nil {
		t.Fatalf("new mailer: %v", err)
	}
	link := "aparta://reset-password?token=abc"
	if err := mailer.SendPasswordReset(context.Background(), "valeria@aparta.sv", link); err != nil {
		t.Fatalf("send: %v", err)
	}
	if auth != "Bearer re_test" {
		t.Fatalf("unexpected auth header %q", auth)
	}
	if got.From != "Aparta <no-reply@aparta.test>" || len(got.To) != 1 || got.To[0] != "valeria@aparta.sv" {
		t.Fatalf("unexpected envelope: %+v", got)
	}
	if !strings.Contains(got.Text, link) {
		t.Fatalf("email body must contain reset link: %q", got.Text)
	}
}

func TestResendMailerReportsAPIErrors(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusUnprocessableEntity)
		_, _ = w.Write([]byte(`{"message":"domain not verified"}`))
	}))
	defer server.Close()

	mailer, err := NewResendMailerWithEndpoint("re_test", "no-reply@aparta.test", server.URL, server.Client())
	if err != nil {
		t.Fatalf("new mailer: %v", err)
	}
	if err := mailer.SendPasswordReset(context.Background(), "a@aparta.sv", "link"); err == nil {
		t.Fatal("expected error on non-2xx response")
	}
}

func TestNewResendMailerRequiresCredentials(t *testing.T) {
	if _, err := NewResendMailer("", "no-reply@aparta.test"); err == nil {
		t.Fatal("expected error without api key")
	}
	if _, err := NewResendMailer("re_test", ""); err == nil {
		t.Fatal("expected error without from address")
	}
}
