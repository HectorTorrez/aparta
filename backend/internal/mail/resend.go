package mail

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

const resendEndpoint = "https://api.resend.com/emails"

type ResendMailer struct {
	apiKey   string
	from     string
	endpoint string
	client   *http.Client
}

func NewResendMailer(apiKey, from string) (*ResendMailer, error) {
	return NewResendMailerWithEndpoint(apiKey, from, resendEndpoint, nil)
}

func NewResendMailerWithEndpoint(apiKey, from, endpoint string, client *http.Client) (*ResendMailer, error) {
	if strings.TrimSpace(apiKey) == "" || strings.TrimSpace(from) == "" {
		return nil, errors.New("resend api key and from address are required")
	}
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}
	return &ResendMailer{
		apiKey:   strings.TrimSpace(apiKey),
		from:     strings.TrimSpace(from),
		endpoint: endpoint,
		client:   client,
	}, nil
}

func (m *ResendMailer) SendPasswordReset(ctx context.Context, to, link string) error {
	return m.send(ctx, to, "Restablece tu contraseña de Aparta", PasswordResetBody(link))
}

func PasswordResetBody(link string) string {
	return strings.Join([]string{
		"Hola,",
		"",
		"Recibimos una solicitud para restablecer la contraseña de tu cuenta de Aparta.",
		"Abre este enlace para crear una nueva contraseña. Vence en 30 minutos:",
		"",
		link,
		"",
		"Si no solicitaste este cambio, ignora este correo; tu contraseña seguirá igual.",
		"",
		"Equipo Aparta",
	}, "\n")
}

func (m *ResendMailer) send(ctx context.Context, to, subject, text string) error {
	payload, err := json.Marshal(map[string]any{
		"from":    m.from,
		"to":      []string{to},
		"subject": subject,
		"text":    text,
	})
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, m.endpoint, bytes.NewReader(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+m.apiKey)
	req.Header.Set("Content-Type", "application/json")
	resp, err := m.client.Do(req)
	if err != nil {
		return fmt.Errorf("resend request: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<14))
		return fmt.Errorf("resend returned %d: %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}
	return nil
}
