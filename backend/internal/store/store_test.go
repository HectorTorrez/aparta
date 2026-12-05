package store

import (
	"bytes"
	"context"
	"encoding/json"
	"math"
	"net/http"
	"net/http/httptest"
	"testing"

	"aparta/backend/internal/httpx"
)

type stubTokenVerifier struct {
	userID string
}

func (s stubTokenVerifier) VerifyPrincipal(token string) (httpx.Principal, error) {
	if token != "good-token" {
		return httpx.Principal{}, http.ErrNoCookie
	}
	return httpx.Principal{UserID: s.userID, Email: "owner@aparta.sv"}, nil
}

type fakeStoreRepo struct {
	store        StoreDTO
	products     map[string]ProductDTO
	reservations map[string]ReservationDTO
}

func newFakeStoreRepo() *fakeStoreRepo {
	return &fakeStoreRepo{
		store: StoreDTO{
			Name:         "Mi tiendita",
			Owner:        "Valeria",
			Products:     []ProductDTO{},
			Reservations: []ReservationDTO{},
		},
		products:     map[string]ProductDTO{},
		reservations: map[string]ReservationDTO{},
	}
}

func (f *fakeStoreRepo) GetStore(_ context.Context, _ string) (StoreDTO, error) {
	out := f.store
	out.Products = make([]ProductDTO, 0, len(f.products))
	for _, p := range f.products {
		out.Products = append(out.Products, p)
	}
	out.Reservations = make([]ReservationDTO, 0, len(f.reservations))
	for _, r := range f.reservations {
		out.Reservations = append(out.Reservations, r)
	}
	return out, nil
}

func (f *fakeStoreRepo) UpdateProfile(_ context.Context, _, owner, name string) error {
	f.store.Owner = owner
	f.store.Name = name
	return nil
}

func (f *fakeStoreRepo) CreateProduct(_ context.Context, _ string, product ProductDTO) error {
	if _, exists := f.products[product.ID]; exists {
		return ErrConflict
	}
	f.products[product.ID] = product
	return nil
}

func (f *fakeStoreRepo) UpdateProductStock(_ context.Context, _, productID string, stock int) error {
	p, ok := f.products[productID]
	if !ok {
		return ErrProductNotFound
	}
	p.Stock = stock
	f.products[productID] = p
	return nil
}

func (f *fakeStoreRepo) DeleteProduct(_ context.Context, _, productID string) error {
	if _, ok := f.products[productID]; !ok {
		return ErrProductNotFound
	}
	delete(f.products, productID)
	return nil
}

func (f *fakeStoreRepo) CreateReservation(_ context.Context, _ string, res ReservationDTO) (ReservationDTO, error) {
	p, ok := f.products[res.ProductID]
	if !ok {
		return ReservationDTO{}, ErrProductNotFound
	}
	if p.Stock <= 0 {
		return ReservationDTO{}, ErrOutOfStock
	}
	var paid float64
	for _, pay := range res.Payments {
		paid = roundCents(paid + pay.Amount)
	}
	if paid > p.Price {
		return ReservationDTO{}, ErrOverpayment
	}
	if _, exists := f.reservations[res.ID]; exists {
		return ReservationDTO{}, ErrConflict
	}
	p.Stock--
	f.products[res.ProductID] = p
	res.Total = p.Price
	f.reservations[res.ID] = res
	return res, nil
}

func (f *fakeStoreRepo) RecordPayment(_ context.Context, _, reservationID string, payment PaymentDTO) (PaymentDTO, error) {
	res, ok := f.reservations[reservationID]
	if !ok {
		return PaymentDTO{}, ErrReservationNotFound
	}
	var paid float64
	for _, existing := range res.Payments {
		if existing.ID == payment.ID {
			return PaymentDTO{}, ErrConflict
		}
		paid = roundCents(paid + existing.Amount)
	}
	if payment.Amount > roundCents(res.Total-paid) {
		return PaymentDTO{}, ErrOverpayment
	}
	res.Payments = append(res.Payments, payment)
	f.reservations[reservationID] = res
	return payment, nil
}

func (f *fakeStoreRepo) MarkDelivered(_ context.Context, _, reservationID, date string) error {
	res, ok := f.reservations[reservationID]
	if !ok {
		return ErrReservationNotFound
	}
	if !res.Delivered {
		res.Delivered = true
		res.DeliveredAt = date
		f.reservations[reservationID] = res
	}
	return nil
}

func (f *fakeStoreRepo) CancelReservation(_ context.Context, _, reservationID string) error {
	res, ok := f.reservations[reservationID]
	if !ok {
		return ErrReservationNotFound
	}
	delete(f.reservations, reservationID)
	if !res.Delivered {
		if p, exists := f.products[res.ProductID]; exists {
			p.Stock++
			f.products[res.ProductID] = p
		}
	}
	return nil
}

func TestStoreHandlersEndToEnd(t *testing.T) {
	repo := newFakeStoreRepo()
	svc := NewService(repo)
	h := NewHandler(svc, stubTokenVerifier{userID: "u1"}, nil)
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	authedReq := func(method, path string, payload any) *httptest.ResponseRecorder {
		var body *bytes.Reader
		if payload != nil {
			raw, _ := json.Marshal(payload)
			body = bytes.NewReader(raw)
		} else {
			body = bytes.NewReader(nil)
		}
		req := httptest.NewRequest(method, path, body)
		req.Header.Set("Authorization", "Bearer good-token")
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		return rec
	}

	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/store", nil))
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without token, got %d", rec.Code)
	}

	rec = authedReq(http.MethodPost, "/products", ProductDTO{
		ID:    "p1",
		Name:  "Tenis",
		Price: 100.004,
		Image: "https://example.com/a.jpg",
		Stock: 1,
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 product, got %d: %s", rec.Code, rec.Body.String())
	}

	rec = authedReq(http.MethodPost, "/products", ProductDTO{
		ID:    "p1",
		Name:  "Tenis",
		Price: 100,
		Image: "https://example.com/a.jpg",
		Stock: 1,
	})
	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 duplicate product, got %d", rec.Code)
	}

	rec = authedReq(http.MethodPost, "/reservations", ReservationDTO{
		ID:        "AP-1",
		Client:    "María   López",
		ProductID: "p1",
		Date:      "2026-12-01",
		Payments:  []PaymentDTO{{ID: "pay-1", Amount: 40, Date: "2026-12-01"}},
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 reservation, got %d: %s", rec.Code, rec.Body.String())
	}

	rec = authedReq(http.MethodPost, "/reservations/AP-1/payments", PaymentDTO{
		ID:     "pay-2",
		Amount: 70,
		Date:   "2026-12-02",
	})
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 overpayment, got %d", rec.Code)
	}

	rec = authedReq(http.MethodPost, "/reservations/AP-1/payments", PaymentDTO{
		ID:     "pay-2",
		Amount: 60,
		Date:   "2026-12-02",
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 payment, got %d", rec.Code)
	}

	rec = authedReq(http.MethodPost, "/reservations/AP-1/deliver", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 deliver with empty body, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestServiceRejectsNonFiniteAndSubCentAmounts(t *testing.T) {
	svc := NewService(newFakeStoreRepo())
	if _, err := svc.CreateProduct(context.Background(), "u1", ProductDTO{
		ID: "p1", Name: "Item", Price: math.NaN(), Image: "img", Stock: 1,
	}); err == nil {
		t.Fatal("expected error for NaN price")
	}
	if _, err := svc.CreateProduct(context.Background(), "u1", ProductDTO{
		ID: "p1", Name: "Item", Price: 0.001, Image: "img", Stock: 1,
	}); err == nil {
		t.Fatal("expected error for sub-cent price that rounds to 0")
	}
	if _, err := svc.RecordPayment(context.Background(), "u1", "AP-1", PaymentDTO{
		ID: "pay-1", Amount: 0.001, Date: "2026-12-01",
	}); err == nil {
		t.Fatal("expected error for sub-cent payment")
	}
}
