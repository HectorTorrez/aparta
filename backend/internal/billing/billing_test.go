package billing

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"aparta/backend/internal/db"
	"aparta/backend/internal/httpx"
)

const testSecret = "secreto-de-prueba"

type memoryRepo struct {
	subscriptions map[string]Subscription
	checkouts     map[string]Checkout
	brands        map[string]BrandDTO
	applied       int
}

func newMemoryRepo() *memoryRepo {
	return &memoryRepo{
		subscriptions: map[string]Subscription{},
		checkouts:     map[string]Checkout{},
		brands:        map[string]BrandDTO{},
	}
}

func (m *memoryRepo) FindSubscription(_ context.Context, userID string) (Subscription, error) {
	subscription, ok := m.subscriptions[userID]
	if !ok {
		return Subscription{}, ErrNoSubscription
	}
	return subscription, nil
}

func (m *memoryRepo) StartTrial(_ context.Context, userID string, until time.Time) error {
	if _, ok := m.subscriptions[userID]; ok {
		return ErrTrialUsed
	}
	m.subscriptions[userID] = Subscription{ProUntil: until, Source: SourceTrial}
	return nil
}

func (m *memoryRepo) CreateCheckout(_ context.Context, checkout Checkout) error {
	m.checkouts[checkout.ID] = checkout
	return nil
}

func (m *memoryRepo) FindCheckout(_ context.Context, id string) (Checkout, error) {
	checkout, ok := m.checkouts[id]
	if !ok {
		return Checkout{}, ErrCheckoutNotFound
	}
	return checkout, nil
}

func (m *memoryRepo) ApplyPayment(_ context.Context, id, _ string, months int, now time.Time) error {
	checkout := m.checkouts[id]
	if checkout.Paid {
		return nil
	}
	checkout.Paid = true
	m.checkouts[id] = checkout
	m.applied++
	from := now
	if current := m.subscriptions[checkout.UserID]; current.ProUntil.After(now) {
		from = current.ProUntil
	}
	m.subscriptions[checkout.UserID] = Subscription{ProUntil: from.AddDate(0, months, 0), Source: SourcePaid}
	return nil
}

func (m *memoryRepo) FindBrand(_ context.Context, userID string) (BrandDTO, error) {
	return m.brands[userID], nil
}

func (m *memoryRepo) SaveBrand(_ context.Context, userID string, brand BrandDTO) error {
	m.brands[userID] = brand
	return nil
}

type stubVerifier struct{}

func (stubVerifier) VerifyPrincipal(token string) (httpx.Principal, error) {
	if token == "" || token == "bad" {
		return httpx.Principal{}, errors.New("invalid")
	}
	return httpx.Principal{UserID: token}, nil
}

type fakeWompi struct {
	server     *httptest.Server
	productive bool
	paidAmount float64
	lastLink   map[string]any
	tokenCalls int
}

func newFakeWompi(t *testing.T) *fakeWompi {
	t.Helper()
	fake := &fakeWompi{}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /connect/token", func(w http.ResponseWriter, r *http.Request) {
		fake.tokenCalls++
		if r.FormValue("client_secret") != testSecret || r.FormValue("audience") != "wompi_api" {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		fmt.Fprint(w, `{"access_token":"t","expires_in":3600}`)
	})
	mux.HandleFunc("POST /EnlacePago", func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer t" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		_ = json.NewDecoder(r.Body).Decode(&fake.lastLink)
		fmt.Fprintf(w, `{"idEnlace":15,"urlEnlace":"https://lk.wompi.sv/yhDt","estaProductivo":%t}`, fake.productive)
	})
	mux.HandleFunc("GET /EnlacePago/15", func(w http.ResponseWriter, _ *http.Request) {
		if fake.paidAmount == 0 {
			fmt.Fprint(w, `{"idEnlace":15,"transaccionCompra":null,"transacciones":[]}`)
			return
		}
		fmt.Fprintf(w, `{"idEnlace":15,"transaccionCompra":{"idTransaccion":"tx-1","monto":%v,"esAprobada":true,"esReal":%t}}`, fake.paidAmount, fake.productive)
	})
	fake.server = httptest.NewServer(mux)
	t.Cleanup(fake.server.Close)
	return fake
}

type harness struct {
	t     *testing.T
	mux   *http.ServeMux
	wompi *fakeWompi
}

func newHarness(t *testing.T, repo Repository, allowTest bool) *harness {
	t.Helper()
	wompi := newFakeWompi(t)
	client := NewWompiClient("app", testSecret)
	client.tokenURL = wompi.server.URL + "/connect/token"
	client.apiURL = wompi.server.URL
	service := NewService(repo, client, Options{
		WebAppURL:         "https://aparta.sv",
		PublicBaseURL:     "https://api.aparta.sv",
		AllowTestPayments: allowTest,
	}, nil)
	mux := http.NewServeMux()
	NewHandler(service, stubVerifier{}, httpx.NewRateLimiter(600, 100), nil).RegisterRoutes(mux)
	return &harness{t: t, mux: mux, wompi: wompi}
}

func (h *harness) call(method, path, user, body string, wantStatus int, target any) {
	h.t.Helper()
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	request.Header.Set("Authorization", "Bearer "+user)
	recorder := httptest.NewRecorder()
	h.mux.ServeHTTP(recorder, request)
	if recorder.Code != wantStatus {
		h.t.Fatalf("%s %s: expected %d, got %d: %s", method, path, wantStatus, recorder.Code, recorder.Body.String())
	}
	if target != nil {
		if err := json.Unmarshal(recorder.Body.Bytes(), target); err != nil {
			h.t.Fatalf("decode %s: %v", path, err)
		}
	}
}

func (h *harness) webhook(checkoutID, transactionID string, amount float64, result string, productive bool, secret string) int {
	h.t.Helper()
	body := fmt.Sprintf(
		`{"Monto":%v,"IdTransaccion":%q,"ResultadoTransaccion":%q,"EsProductiva":%t,"EnlacePago":{"Id":15,"IdentificadorEnlaceComercio":%q}}`,
		amount, transactionID, result, productive, checkoutID,
	)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(body))
	request := httptest.NewRequest(http.MethodPost, "/billing/webhooks/wompi", strings.NewReader(body))
	request.Header.Set("wompi_hash", hex.EncodeToString(mac.Sum(nil)))
	recorder := httptest.NewRecorder()
	h.mux.ServeHTTP(recorder, request)
	return recorder.Code
}

func (h *harness) status(user string) StatusDTO {
	h.t.Helper()
	var status StatusDTO
	h.call(http.MethodGet, "/billing", user, "", http.StatusOK, &status)
	return status
}

func (h *harness) checkout(user, cycle string) CheckoutDTO {
	h.t.Helper()
	var checkout CheckoutDTO
	h.call(http.MethodPost, "/billing/checkouts", user, fmt.Sprintf(`{"cycle":%q}`, cycle), http.StatusOK, &checkout)
	return checkout
}

func TestTrialCanOnlyBeUsedOnce(t *testing.T) {
	h := newHarness(t, newMemoryRepo(), true)
	if status := h.status("u1"); status.Plan != PlanFree || !status.TrialAvailable {
		t.Fatalf("unexpected initial status: %+v", status)
	}
	var status StatusDTO
	h.call(http.MethodPost, "/billing/trial", "u1", "", http.StatusOK, &status)
	if status.Plan != PlanPro || !status.OnTrial || status.TrialAvailable {
		t.Fatalf("unexpected trial status: %+v", status)
	}
	h.call(http.MethodPost, "/billing/trial", "u1", "", http.StatusConflict, nil)
}

func TestCheckoutSendsServerPriceAndWebhookActivatesOnce(t *testing.T) {
	repo := newMemoryRepo()
	h := newHarness(t, repo, false)
	h.wompi.productive = true
	checkout := h.checkout("u1", CycleAnnual)
	if h.wompi.lastLink["monto"] != 59.99 || h.wompi.lastLink["identificadorEnlaceComercio"] != checkout.ID {
		t.Fatalf("unexpected link payload: %+v", h.wompi.lastLink)
	}
	for range 2 {
		if code := h.webhook(checkout.ID, "tx-1", 59.99, "ExitosaAprobada", true, testSecret); code != http.StatusOK {
			t.Fatalf("expected 200 webhook, got %d", code)
		}
	}
	if repo.applied != 1 {
		t.Fatalf("payment must be applied once, got %d", repo.applied)
	}
	if status := h.status("u1"); status.Plan != PlanPro || status.OnTrial {
		t.Fatalf("expected paid pro, got %+v", status)
	}
}

func TestWebhookRejectsForgedOrInsufficientPayments(t *testing.T) {
	repo := newMemoryRepo()
	h := newHarness(t, repo, false)
	h.wompi.productive = true
	checkout := h.checkout("u1", CycleMonthly)
	if code := h.webhook(checkout.ID, "tx", 7.99, "ExitosaAprobada", true, "otro-secreto"); code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for forged webhook, got %d", code)
	}
	h.webhook(checkout.ID, "tx", 0.01, "ExitosaAprobada", true, testSecret)
	h.webhook(checkout.ID, "tx", 7.99, "Denegada", true, testSecret)
	h.webhook(checkout.ID, "tx", 7.99, "ExitosaAprobada", false, testSecret)
	if repo.applied != 0 {
		t.Fatal("invalid payments must not activate pro")
	}
	if code := h.webhook("desconocido", "tx", 7.99, "ExitosaAprobada", true, testSecret); code != http.StatusOK {
		t.Fatalf("unknown checkout must be acknowledged, got %d", code)
	}
}

func TestProductionRefusesTestModeLinks(t *testing.T) {
	h := newHarness(t, newMemoryRepo(), false)
	h.call(http.MethodPost, "/billing/checkouts", "u1", `{"cycle":"monthly"}`, http.StatusServiceUnavailable, nil)
}

func TestConfirmReconcilesWithoutWebhook(t *testing.T) {
	h := newHarness(t, newMemoryRepo(), true)
	checkout := h.checkout("u1", CycleMonthly)
	path := "/billing/checkouts/" + checkout.ID + "/confirm"
	var confirmation ConfirmationDTO
	h.call(http.MethodPost, path, "u1", "", http.StatusOK, &confirmation)
	if confirmation.Paid {
		t.Fatal("unpaid checkout must stay pending")
	}
	h.call(http.MethodPost, path, "u2", "", http.StatusNotFound, nil)
	h.wompi.paidAmount = 7.99
	h.call(http.MethodPost, path, "u1", "", http.StatusOK, &confirmation)
	if !confirmation.Paid || confirmation.Billing.Plan != PlanPro {
		t.Fatalf("expected paid confirmation, got %+v", confirmation)
	}
	if h.wompi.tokenCalls != 1 {
		t.Fatalf("token should be cached, got %d calls", h.wompi.tokenCalls)
	}
}

func TestBrandRequiresProAndValidValues(t *testing.T) {
	h := newHarness(t, newMemoryRepo(), true)
	valid := `{"logoUrl":"https://api.aparta.sv/uploads/a.jpg","color":"#144A3A","message":"Gracias"}`
	h.call(http.MethodPut, "/brand", "u1", valid, http.StatusForbidden, nil)
	h.call(http.MethodPost, "/billing/trial", "u1", "", http.StatusOK, nil)
	h.call(http.MethodPut, "/brand", "u1", valid, http.StatusOK, nil)
	h.call(http.MethodPut, "/brand", "u1", `{"color":"red;x"}`, http.StatusBadRequest, nil)
	h.call(http.MethodPut, "/brand", "u1", `{"logoUrl":"javascript:alert(1)"}`, http.StatusBadRequest, nil)
	h.call(http.MethodGet, "/brand", "bad", "", http.StatusUnauthorized, nil)
}

func TestPaymentsDisabledWithoutProvider(t *testing.T) {
	service := NewService(newMemoryRepo(), nil, Options{}, nil)
	if _, err := service.CreateCheckout(context.Background(), "u1", CycleMonthly); !errors.Is(err, ErrPaymentsDisabled) {
		t.Fatalf("expected disabled payments, got %v", err)
	}
	status, err := service.Status(context.Background(), "u1")
	if err != nil || status.PaymentsEnabled {
		t.Fatalf("unexpected status %+v %v", status, err)
	}
}

func TestPostgresExtendsPaidTime(t *testing.T) {
	databaseURL := os.Getenv("TEST_DATABASE_URL")
	if databaseURL == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	pool, err := db.Connect(ctx, databaseURL)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	var userID string
	if err := pool.QueryRow(ctx, `INSERT INTO users (email, owner, store_name) VALUES ($1, 'Ana', 'Tienda') RETURNING id::text`, fmt.Sprintf("billing-%d@example.com", time.Now().UnixNano())).Scan(&userID); err != nil {
		t.Fatal(err)
	}
	defer func() { _, _ = pool.Exec(ctx, `DELETE FROM users WHERE id = $1`, userID) }()

	h := newHarness(t, NewPostgresRepository(pool), true)
	h.call(http.MethodPost, "/billing/trial", userID, "", http.StatusOK, nil)
	h.call(http.MethodPost, "/billing/trial", userID, "", http.StatusConflict, nil)
	checkout := h.checkout(userID, CycleMonthly)
	for range 2 {
		if code := h.webhook(checkout.ID, "tx-"+userID, 7.99, "ExitosaAprobada", false, testSecret); code != http.StatusOK {
			t.Fatalf("expected 200 webhook, got %d", code)
		}
	}
	status := h.status(userID)
	until, err := time.Parse(time.RFC3339, *status.ProUntil)
	if err != nil {
		t.Fatal(err)
	}
	expected := time.Now().AddDate(0, 0, TrialDays).AddDate(0, 1, 0)
	if difference := until.Sub(expected).Abs(); difference > 4*24*time.Hour {
		t.Fatalf("paid month must extend the trial: got %s, expected near %s", until, expected)
	}
	h.call(http.MethodPut, "/brand", userID, `{"color":"#144A3A","message":"Hola"}`, http.StatusOK, nil)
	var brand BrandDTO
	h.call(http.MethodGet, "/brand", userID, "", http.StatusOK, &brand)
	if brand.Message != "Hola" {
		t.Fatalf("unexpected brand %+v", brand)
	}
}
