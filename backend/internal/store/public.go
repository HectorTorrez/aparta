package store

import (
	"errors"
	"fmt"
	"html/template"
	"math"
	"net/http"
	"strings"

	"aparta/backend/internal/httpx"
)

const receiptPolicy = "default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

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
<meta name="robots" content="noindex">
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
    {{if .Brand.LogoURL}}<img class="logo" src="{{.Brand.LogoURL}}" alt="" width="52" height="52">{{end}}
    <div>
      <strong>{{.Store}}</strong>
      <div class="muted">Apartado de {{.Client}}</div>
    </div>
  </div>
  <div class="card hero"{{if .Brand.Color}} style="background:{{.Brand.Color}}"{{end}}>
    {{if .ProductImg}}<img src="{{.ProductImg}}" alt="{{.ProductName}}" width="460" height="220" fetchpriority="high">{{end}}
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
		brand.LogoURL = thumbnailURL(brand.LogoURL, 160)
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
	w.Header().Set("Content-Security-Policy", receiptPolicy)
	w.Header().Set("X-Robots-Tag", "noindex")
	w.WriteHeader(http.StatusOK)
	_ = publicReceiptTemplate.Execute(w, view)
}

func formatUSD(amount float64) string {
	return fmt.Sprintf("$%.2f", roundCents(amount))
}
