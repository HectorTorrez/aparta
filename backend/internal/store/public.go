package store

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"html/template"
	"io"
	"math"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"aparta/backend/internal/httpx"
)

const maxPhotoUploadBytes = 5 << 20

var safeUploadFilename = regexp.MustCompile(`^[a-f0-9]{32}\.(jpg|png|webp)$`)

var allowedPhotoTypes = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

type publicReceiptView struct {
	Store       string
	Brand       PublicBrandDTO
	Client      string
	ProductName string
	ProductImg  string
	Status      string
	Total       string
	Paid        string
	Remaining   string
	ProgressPct int
	Folio       string
	Date        string
	Due         string
	Payments    []publicPaymentView
}

type publicPaymentView struct {
	Amount string
	Date   string
}

var publicReceiptTemplate = template.Must(template.New("receipt").Parse(`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>{{.Store}} · Apartado {{.Folio}}</title>
<style>
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#F5F5F7;color:#17171A;padding:20px 16px}
.wrap{max-width:460px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.card{background:#fff;border-radius:18px;padding:18px;box-shadow:0 2px 10px rgba(0,0,0,.05)}
.hero{background:#17171A;color:#fff;overflow:hidden;padding:0}
.hero img{width:100%;height:220px;object-fit:cover;display:block}
.hero-body{padding:18px}
.store{display:flex;align-items:center;gap:12px}
.logo{width:52px;height:52px;border-radius:14px;object-fit:cover;flex:none}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #ECECF0}
.row:last-child{border-bottom:none}
.muted{color:#5B5B64;font-size:14px}
.badge{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.18);font-size:13px;font-weight:600}
.amount{font-size:34px;font-weight:700;margin:8px 0 4px}
.bar{height:6px;border-radius:3px;background:rgba(255,255,255,.25);overflow:hidden;margin-top:12px}
.fill{height:100%;background:#fff}
</style>
</head>
<body>
<div class="wrap">
  <div class="store">
    {{if .Brand.LogoURL}}<img class="logo" src="{{.Brand.LogoURL}}" alt="">{{end}}
    <div>
      <strong>{{.Store}}</strong>
      <div class="muted">Apartado de {{.Client}}</div>
    </div>
  </div>
  <div class="card hero"{{if .Brand.Color}} style="background:{{.Brand.Color}}"{{end}}>
    {{if .ProductImg}}<img src="{{.ProductImg}}" alt="{{.ProductName}}">{{end}}
    <div class="hero-body">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span style="font-weight:600">{{.ProductName}}</span>
        <span class="badge">{{.Status}}</span>
      </div>
      <div class="amount">{{.Remaining}}</div>
      <div style="opacity:.8;font-size:14px">Pagado {{.Paid}} de {{.Total}}</div>
      <div class="bar"><div class="fill" style="width:{{.ProgressPct}}%"></div></div>
    </div>
  </div>
  <div class="card">
    <div class="row"><span class="muted">Folio</span><strong>{{.Folio}}</strong></div>
    <div class="row"><span class="muted">Apartado el</span><strong>{{.Date}}</strong></div>
    <div class="row"><span class="muted">Entrega</span><strong>{{.Due}}</strong></div>
  </div>
  {{if .Payments}}
  <div class="card">
    <div style="font-weight:600;margin-bottom:6px">Historial de abonos</div>
    {{range .Payments}}
    <div class="row"><span class="muted">{{.Date}}</span><strong>{{.Amount}}</strong></div>
    {{end}}
  </div>
  {{end}}
  {{if .Brand.Message}}<div class="card">{{.Brand.Message}}</div>{{end}}
</div>
</body>
</html>`))

func (h *Handler) resolveBaseURL(r *http.Request) string {
	if h.publicBaseURL != "" {
		return h.publicBaseURL
	}
	scheme := "http"
	if r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https") {
		scheme = "https"
	}
	return fmt.Sprintf("%s://%s", scheme, r.Host)
}

func (h *Handler) CreatePublicLink(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	reservationID := r.PathValue("id")
	token, err := h.service.CreatePublicLink(r.Context(), principal.UserID, reservationID)
	if err != nil {
		var valErr *ValidationError
		switch {
		case errors.As(err, &valErr):
			httpx.WriteError(w, http.StatusBadRequest, valErr.Message)
		case errors.Is(err, ErrReservationNotFound):
			httpx.WriteError(w, http.StatusNotFound, "Apartado no encontrado.")
		default:
			h.logger.Error("create public link failed", "error", err, "user_id", principal.UserID, "reservation_id", reservationID)
			httpx.WriteError(w, http.StatusInternalServerError, "No pudimos generar el enlace del apartado.")
		}
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]string{
		"token": token,
		"url":   fmt.Sprintf("%s/public/apartados/%s", h.resolveBaseURL(r), token),
	})
}

func (h *Handler) GetPublicSnapshot(w http.ResponseWriter, r *http.Request) {
	token := r.PathValue("token")
	snapshot, err := h.service.GetPublicSnapshot(r.Context(), token)
	if err != nil {
		if errors.Is(err, ErrPublicLinkNotFound) {
			httpx.WriteError(w, http.StatusNotFound, "Este enlace no es válido o el apartado fue eliminado.")
			return
		}
		h.logger.Error("get public snapshot failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos cargar el apartado.")
		return
	}

	if strings.Contains(r.Header.Get("Accept"), "application/json") {
		httpx.WriteJSON(w, http.StatusOK, snapshot)
		return
	}

	var paidTotal float64
	payments := make([]publicPaymentView, 0, len(snapshot.Reservation.Payments))
	for _, p := range snapshot.Reservation.Payments {
		paidTotal = roundCents(paidTotal + p.Amount)
		payments = append(payments, publicPaymentView{
			Amount: formatUSD(p.Amount),
			Date:   p.Date,
		})
	}
	remaining := math.Max(0, roundCents(snapshot.Reservation.Total-paidTotal))
	pct := 100
	if snapshot.Reservation.Total > 0 {
		pct = int(math.Min(100, math.Floor((paidTotal/snapshot.Reservation.Total)*100)))
		if remaining > 0 && pct > 99 {
			pct = 99
		}
	}
	status := "En curso"
	if snapshot.Reservation.Delivered {
		status = "Entregado"
	} else if remaining == 0 {
		status = "Pagado"
	}
	due := snapshot.Reservation.Due
	if snapshot.Reservation.Delivered {
		due = "Ya entregado"
	} else if due == "" {
		due = "Por coordinar"
	}

	var brand PublicBrandDTO
	if snapshot.Brand != nil {
		brand = *snapshot.Brand
	}
	view := publicReceiptView{
		Brand:       brand,
		Store:       snapshot.Store,
		Client:      snapshot.Reservation.Client,
		ProductName: snapshot.Product.Name,
		ProductImg:  snapshot.Product.Image,
		Status:      status,
		Total:       formatUSD(snapshot.Reservation.Total),
		Paid:        formatUSD(paidTotal),
		Remaining:   formatUSD(remaining),
		ProgressPct: pct,
		Folio:       snapshot.Reservation.ID,
		Date:        snapshot.Reservation.Date,
		Due:         due,
		Payments:    payments,
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.WriteHeader(http.StatusOK)
	_ = publicReceiptTemplate.Execute(w, view)
}

func formatUSD(amount float64) string {
	return fmt.Sprintf("$%.2f", roundCents(amount))
}

func (h *Handler) UploadPhoto(w http.ResponseWriter, r *http.Request) {
	if _, ok := httpx.PrincipalFromContext(r.Context()); !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	if h.uploadDir == "" {
		httpx.WriteError(w, http.StatusServiceUnavailable, "El almacenamiento de fotos no está configurado.")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxPhotoUploadBytes+1024)
	var data []byte
	var err error
	contentType := r.Header.Get("Content-Type")
	if strings.HasPrefix(contentType, "multipart/form-data") {
		if parseErr := r.ParseMultipartForm(maxPhotoUploadBytes); parseErr != nil {
			httpx.WriteError(w, http.StatusBadRequest, "La foto supera el límite permitido de 5 MB.")
			return
		}
		file, _, fileErr := r.FormFile("file")
		if fileErr != nil {
			httpx.WriteError(w, http.StatusBadRequest, "Falta el archivo de imagen.")
			return
		}
		defer file.Close()
		data, err = io.ReadAll(io.LimitReader(file, maxPhotoUploadBytes+1))
	} else {
		data, err = io.ReadAll(io.LimitReader(r.Body, maxPhotoUploadBytes+1))
	}
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "No pudimos leer la imagen enviada.")
		return
	}
	if len(data) == 0 || len(data) > maxPhotoUploadBytes {
		httpx.WriteError(w, http.StatusBadRequest, "La foto debe pesar entre 1 byte y 5 MB.")
		return
	}

	detected := http.DetectContentType(data)
	ext, allowed := allowedPhotoTypes[detected]
	if !allowed {
		httpx.WriteError(w, http.StatusBadRequest, "Formato de imagen no permitido. Usa JPG, PNG o WebP.")
		return
	}

	if err := os.MkdirAll(h.uploadDir, 0o750); err != nil {
		h.logger.Error("create upload dir failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos guardar la foto.")
		return
	}

	nameBytes := make([]byte, 16)
	if _, err := rand.Read(nameBytes); err != nil {
		h.logger.Error("generate upload filename failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos guardar la foto.")
		return
	}
	filename := hex.EncodeToString(nameBytes) + ext
	targetPath := filepath.Join(h.uploadDir, filename)
	if err := os.WriteFile(targetPath, data, 0o640); err != nil {
		h.logger.Error("write upload file failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos guardar la foto.")
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]string{
		"url": fmt.Sprintf("%s/uploads/%s", h.resolveBaseURL(r), filename),
	})
}

func (h *Handler) ServeUploadedPhoto(w http.ResponseWriter, r *http.Request) {
	if h.uploadDir == "" {
		http.NotFound(w, r)
		return
	}
	filename := r.PathValue("filename")
	if !safeUploadFilename.MatchString(filename) {
		http.NotFound(w, r)
		return
	}
	targetPath := filepath.Join(h.uploadDir, filename)
	data, err := os.ReadFile(targetPath)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", http.DetectContentType(data))
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(data)
}
