package store

import (
	"bytes"
	"context"
	"encoding/binary"
	"encoding/json"
	"image"
	"image/jpeg"
	"image/png"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
)

func sampleJPEG(t *testing.T, width, height int) []byte {
	t.Helper()
	var out bytes.Buffer
	if err := jpeg.Encode(&out, image.NewRGBA(image.Rect(0, 0, width, height)), nil); err != nil {
		t.Fatalf("encode jpeg: %v", err)
	}
	return out.Bytes()
}

func upload(t *testing.T, mux *http.ServeMux, data []byte) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/uploads/photos", bytes.NewReader(data))
	req.Header.Set("Authorization", "Bearer good-token")
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	return rec
}

func TestPhotoThumbnailsAndAccountDeletion(t *testing.T) {
	dir := t.TempDir()
	handler := NewHandler(NewService(newFakeStoreRepo()), stubTokenVerifier{userID: "u1"}, nil).
		WithMediaConfig(dir, "https://api.aparta.app")
	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	rec := upload(t, mux, sampleJPEG(t, 800, 400))
	if rec.Code != http.StatusCreated {
		t.Fatalf("upload: %d %s", rec.Code, rec.Body.String())
	}
	var created struct {
		URL string `json:"url"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &created); err != nil {
		t.Fatal(err)
	}
	path := strings.TrimPrefix(created.URL, "https://api.aparta.app")

	for query, width := range map[string]int{"": 800, "?w=320": 320, "?w=321": 800, "?w=x": 800} {
		photo := httptest.NewRecorder()
		mux.ServeHTTP(photo, httptest.NewRequest(http.MethodGet, path+query, nil))
		size, _, err := image.DecodeConfig(photo.Body)
		if err != nil || size.Width != width {
			t.Fatalf("%q: expected width %d, got %d (%v)", query, width, size.Width, err)
		}
	}

	remove, err := handler.PrepareAccountDeletion(context.Background(), "u1")
	if err != nil {
		t.Fatal(err)
	}
	remove()
	left, err := os.ReadDir(dir)
	if err != nil || len(left) != 0 {
		t.Fatalf("expected no photos after account deletion, got %d (%v)", len(left), err)
	}
}

func TestUploadRejectsDecompressionBombs(t *testing.T) {
	handler := NewHandler(NewService(newFakeStoreRepo()), stubTokenVerifier{userID: "u1"}, nil).
		WithMediaConfig(t.TempDir(), "")
	mux := http.NewServeMux()
	handler.RegisterRoutes(mux)

	var small bytes.Buffer
	if err := png.Encode(&small, image.NewGray(image.Rect(0, 0, 1, 1))); err != nil {
		t.Fatal(err)
	}
	bomb := small.Bytes()
	binary.BigEndian.PutUint32(bomb[16:], 60000)
	binary.BigEndian.PutUint32(bomb[20:], 60000)
	if rec := upload(t, mux, bomb); rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", rec.Code)
	}
}

func TestServiceRejectsUnsafeInput(t *testing.T) {
	service := NewService(newFakeStoreRepo())
	ctx := context.Background()
	product := ProductDTO{ID: "p", Name: "Bolso", Price: 10, Stock: 1}
	for _, uri := range []string{"javascript:alert(1)", "data:image/png;base64,AAAA", "file:///etc/passwd", "https://"} {
		product.Image = uri
		if _, err := service.CreateProduct(ctx, "u1", product); err == nil {
			t.Fatalf("expected %q to be rejected", uri)
		}
	}
	product.Image = "https://example.com/a.jpg"
	product.Stock = stockMax + 1
	if _, err := service.CreateProduct(ctx, "u1", product); err == nil {
		t.Fatal("expected stock above the maximum to be rejected")
	}
	if _, err := service.CreateReservation(ctx, "u1", ReservationDTO{ID: "r", Client: "Ana", ProductID: "p", Date: "mañana"}); err == nil {
		t.Fatal("expected an invalid date to be rejected")
	}
	if err := service.MarkDelivered(ctx, "u1", "r", "<b>"); err == nil {
		t.Fatal("expected an invalid delivery date to be rejected")
	}
}
