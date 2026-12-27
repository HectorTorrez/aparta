package billing

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

const (
	wompiTokenURL       = "https://id.wompi.sv/connect/token"
	wompiAPIURL         = "https://api.wompi.sv"
	wompiMaxBodyBytes   = 1 << 20
	wompiTokenLeeway    = time.Minute
	wompiApprovedResult = "ExitosaAprobada"
)

type WompiClient struct {
	clientID     string
	clientSecret string
	tokenURL     string
	apiURL       string
	http         *http.Client

	mu           sync.Mutex
	token        string
	tokenExpires time.Time
}

func NewWompiClient(clientID, clientSecret string) *WompiClient {
	return &WompiClient{
		clientID:     clientID,
		clientSecret: clientSecret,
		tokenURL:     wompiTokenURL,
		apiURL:       wompiAPIURL,
		http:         &http.Client{Timeout: 12 * time.Second},
	}
}

func (c *WompiClient) CreateLink(ctx context.Context, request LinkRequest) (Link, error) {
	payload := map[string]any{
		"identificadorEnlaceComercio": request.CheckoutID,
		"monto":                       float64(request.AmountCents) / 100,
		"nombreProducto":              request.ProductName,
		"configuracion": map[string]any{
			"urlRedirect":        request.RedirectURL,
			"urlRetorno":         request.RedirectURL,
			"urlWebhook":         request.WebhookURL,
			"esMontoEditable":    false,
			"esCantidadEditable": false,
			"cantidadPorDefecto": 1,
		},
		"limitesDeUso": map[string]any{"cantidadMaximaPagosExitosos": 1},
	}
	var response struct {
		ID         int64  `json:"idEnlace"`
		URL        string `json:"urlEnlace"`
		Productive bool   `json:"estaProductivo"`
	}
	if err := c.call(ctx, http.MethodPost, "/EnlacePago", payload, &response); err != nil {
		return Link{}, err
	}
	if response.ID == 0 || !strings.HasPrefix(response.URL, "https://") {
		return Link{}, errors.New("wompi returned an incomplete payment link")
	}
	return Link{ID: response.ID, URL: response.URL, Productive: response.Productive}, nil
}

type wompiTransaction struct {
	ID       string  `json:"idTransaccion"`
	Amount   float64 `json:"monto"`
	Approved bool    `json:"esAprobada"`
	Real     bool    `json:"esReal"`
}

func (c *WompiClient) FindApprovedPayment(ctx context.Context, linkID int64) (*Payment, error) {
	var response struct {
		CheckoutID   string             `json:"nombreEnlace"`
		Latest       *wompiTransaction  `json:"transaccionCompra"`
		Transactions []wompiTransaction `json:"transacciones"`
	}
	if err := c.call(ctx, http.MethodGet, fmt.Sprintf("/EnlacePago/%d", linkID), nil, &response); err != nil {
		return nil, err
	}
	candidates := response.Transactions
	if response.Latest != nil {
		candidates = append(candidates, *response.Latest)
	}
	for _, transaction := range candidates {
		if transaction.Approved && transaction.ID != "" {
			return &Payment{
				CheckoutID:    response.CheckoutID,
				TransactionID: transaction.ID,
				AmountCents:   toCents(transaction.Amount),
				Approved:      true,
				Real:          transaction.Real,
			}, nil
		}
	}
	return nil, nil
}

func (c *WompiClient) ParseWebhook(body []byte, signature string) (Payment, error) {
	received, err := hex.DecodeString(strings.TrimSpace(signature))
	if err != nil || len(received) == 0 {
		return Payment{}, ErrInvalidSignature
	}
	mac := hmac.New(sha256.New, []byte(c.clientSecret))
	mac.Write(body)
	if !hmac.Equal(received, mac.Sum(nil)) {
		return Payment{}, ErrInvalidSignature
	}
	var event struct {
		TransactionID string  `json:"IdTransaccion"`
		Amount        float64 `json:"Monto"`
		Result        string  `json:"ResultadoTransaccion"`
		Productive    bool    `json:"EsProductiva"`
		Link          struct {
			CheckoutID string `json:"IdentificadorEnlaceComercio"`
		} `json:"EnlacePago"`
	}
	if err := json.Unmarshal(body, &event); err != nil {
		return Payment{}, ErrInvalidWebhookBody
	}
	return Payment{
		CheckoutID:    event.Link.CheckoutID,
		TransactionID: event.TransactionID,
		AmountCents:   toCents(event.Amount),
		Approved:      event.Result == wompiApprovedResult,
		Real:          event.Productive,
	}, nil
}

func (c *WompiClient) call(ctx context.Context, method, path string, payload, target any) error {
	token, err := c.accessToken(ctx)
	if err != nil {
		return err
	}
	var body io.Reader
	if payload != nil {
		encoded, err := json.Marshal(payload)
		if err != nil {
			return err
		}
		body = bytes.NewReader(encoded)
	}
	request, err := http.NewRequestWithContext(ctx, method, c.apiURL+path, body)
	if err != nil {
		return err
	}
	request.Header.Set("Authorization", "Bearer "+token)
	request.Header.Set("Content-Type", "application/json")
	return c.do(request, target)
}

func (c *WompiClient) accessToken(ctx context.Context) (string, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.token != "" && time.Now().Before(c.tokenExpires) {
		return c.token, nil
	}
	form := url.Values{
		"grant_type":    {"client_credentials"},
		"audience":      {"wompi_api"},
		"client_id":     {c.clientID},
		"client_secret": {c.clientSecret},
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, c.tokenURL, strings.NewReader(form.Encode()))
	if err != nil {
		return "", err
	}
	request.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	var response struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   int    `json:"expires_in"`
	}
	if err := c.do(request, &response); err != nil {
		return "", fmt.Errorf("wompi authentication: %w", err)
	}
	if response.AccessToken == "" {
		return "", errors.New("wompi authentication returned no token")
	}
	c.token = response.AccessToken
	c.tokenExpires = time.Now().Add(time.Duration(response.ExpiresIn)*time.Second - wompiTokenLeeway)
	return c.token, nil
}

func (c *WompiClient) do(request *http.Request, target any) error {
	response, err := c.http.Do(request)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	body, err := io.ReadAll(io.LimitReader(response.Body, wompiMaxBodyBytes))
	if err != nil {
		return err
	}
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return fmt.Errorf("wompi responded %d", response.StatusCode)
	}
	return json.Unmarshal(body, target)
}

func toCents(amount float64) int {
	return int(math.Round(amount * 100))
}
