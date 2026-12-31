package store

import (
	"errors"
	"fmt"
	"html/template"
	"math"
	"net/http"
	"strings"
	"time"
	"unicode"

	"aparta/backend/internal/httpx"
)

const receiptPolicy = "default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

var spanishShortMonths = [...]string{
	"", "ene", "feb", "mar", "abr", "may", "jun",
	"jul", "ago", "sep", "oct", "nov", "dic",
}

type publicReceiptView struct {
	Store         string
	StoreInitials string
	Brand         PublicBrandDTO
	Client        string
	ProductName   string
	ProductImg    string
	Status        string
	BalanceLabel  string
	Total         string
	Paid          string
	Remaining     string
	ProgressPct   int
	Folio         string
	Date          string
	Due           string
	Overdue       bool
	Payments      []publicPaymentView
}

type publicPaymentView struct {
	Label  string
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
<meta property="og:title" content="{{.Store}} · Estado de tu apartado">
<meta property="og:description" content="Consulta tus abonos y saldo actualizado.">
<meta property="og:type" content="website">
<title>{{.Store}} · Apartado {{.Folio}}</title>
<style>
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#F5F5F7;color:#17171A;padding:20px 16px 32px}
.wrap{max-width:460px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.card{background:#fff;border-radius:18px;padding:18px;box-shadow:0 2px 10px rgba(0,0,0,.05)}
.hero{background:#17171A;color:#fff;overflow:hidden;padding:0}
.hero img{width:100%;height:220px;object-fit:cover;display:block}
.hero-body{padding:18px}
.store{display:flex;align-items:center;gap:12px}
.logo{width:52px;height:52px;border-radius:14px;object-fit:cover;flex:none}
.initials{width:52px;height:52px;border-radius:14px;background:#17171A;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;letter-spacing:-.02em;flex:none}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #ECECF0}
.row:last-child{border-bottom:none}
.muted{color:#5B5B64;font-size:14px}
.danger{color:#C81E3A}
.badge{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.18);font-size:13px;font-weight:600;white-space:nowrap}
.caption{opacity:.78;font-size:13px;font-weight:500;margin-top:12px}
.amount{font-size:34px;font-weight:700;margin:2px 0 4px;font-variant-numeric:tabular-nums}
.bar{height:6px;border-radius:3px;background:rgba(255,255,255,.25);overflow:hidden;margin-top:12px}
.fill{height:100%;background:#fff}
.pay-meta{display:flex;flex-direction:column;gap:2px}
.pay-label{font-weight:500;font-size:15px}
.footer{text-align:center;font-size:13px;color:#6E6E78;padding-top:4px}
.footer a{color:#17171A;font-weight:600;text-decoration:none}
</style>
</head>
<body>
<div class="wrap">
  <div class="store">
    {{if .Brand.LogoURL}}<img class="logo" src="{{.Brand.LogoURL}}" alt="" width="52" height="52">{{else}}<div class="initials"{{if .Brand.Color}} style="background:{{.Brand.Color}}"{{end}}>{{.StoreInitials}}</div>{{end}}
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
      <div class="caption">{{.BalanceLabel}}</div>
      <div class="amount">{{.Remaining}}</div>
      <div style="opacity:.82;font-size:14px">Pagado {{.Paid}} de {{.Total}}</div>
      <div class="bar"><div class="fill" style="width:{{.ProgressPct}}%"></div></div>
    </div>
  </div>
  <div class="card">
    <div class="row"><span class="muted">Folio</span><strong>{{.Folio}}</strong></div>
    <div class="row"><span class="muted">Apartado el</span><strong>{{.Date}}</strong></div>
    <div class="row"><span class="muted">Entrega</span><strong{{if .Overdue}} class="danger"{{end}}>{{.Due}}</strong></div>
  </div>
  {{if .Payments}}
  <div class="card">
    <div style="font-weight:600;margin-bottom:6px">Historial de abonos</div>
    {{range .Payments}}
    <div class="row">
      <div class="pay-meta">
        <span class="pay-label">{{.Label}}</span>
        <span class="muted">{{.Date}}</span>
      </div>
      <strong style="font-variant-numeric:tabular-nums">{{.Amount}}</strong>
    </div>
    {{end}}
  </div>
  {{end}}
  {{if .Brand.Message}}<div class="card">{{.Brand.Message}}</div>{{end}}
  <div class="footer">Comprobante generado con <a href="https://aparta.app">aparta</a></div>
</div>
</body>
</html>`))

var publicNotFoundTemplate = template.Must(template.New("receipt-404").Parse(`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Apartado no disponible · Aparta</title>
<style>
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#F5F5F7;color:#17171A;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 16px;box-sizing:border-box}
.card{max-width:400px;width:100%;background:#fff;border-radius:18px;padding:28px 22px;box-shadow:0 2px 10px rgba(0,0,0,.06);text-align:center}
h1{font-size:20px;margin:0 0 8px;letter-spacing:-.02em}
p{margin:0;color:#5B5B64;font-size:15px;line-height:1.5}
.brand{margin-top:20px;font-size:13px;color:#6E6E78}
.brand a{color:#17171A;font-weight:700;text-decoration:none}
</style>
</head>
<body>
<div class="card">
  <h1>Este enlace no está disponible</h1>
  <p>El apartado pudo haber sido eliminado o el enlace ya no es válido. Pide a la tienda un enlace actualizado.</p>
  <div class="brand"><a href="https://aparta.app">aparta</a></div>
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
	wantsJSON := strings.Contains(r.Header.Get("Accept"), "application/json")
	snapshot, err := h.service.GetPublicSnapshot(r.Context(), token)
	if err != nil {
		if errors.Is(err, ErrPublicLinkNotFound) {
			if wantsJSON {
				httpx.WriteError(w, http.StatusNotFound, "Este enlace no es válido o el apartado fue eliminado.")
				return
			}
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Header().Set("Referrer-Policy", "no-referrer")
			w.Header().Set("Content-Security-Policy", receiptPolicy)
			w.Header().Set("X-Robots-Tag", "noindex")
			w.WriteHeader(http.StatusNotFound)
			_ = publicNotFoundTemplate.Execute(w, nil)
			return
		}
		h.logger.Error("get public snapshot failed", "error", err)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos cargar el apartado.")
		return
	}

	if wantsJSON {
		httpx.WriteJSON(w, http.StatusOK, snapshot)
		return
	}

	var paidTotal float64
	for _, p := range snapshot.Reservation.Payments {
		paidTotal = roundCents(paidTotal + p.Amount)
	}
	remaining := math.Max(0, roundCents(snapshot.Reservation.Total-paidTotal))

	payments := make([]publicPaymentView, 0, len(snapshot.Reservation.Payments))
	lastIdx := len(snapshot.Reservation.Payments) - 1
	for i, p := range snapshot.Reservation.Payments {
		label := "Abono"
		if i == 0 {
			label = "Anticipo"
		} else if i == lastIdx && remaining == 0 {
			label = "Pago final"
		}
		payments = append(payments, publicPaymentView{
			Label:  label,
			Amount: formatUSD(p.Amount),
			Date:   formatSpanishDate(p.Date),
		})
	}

	pct := 100
	if snapshot.Reservation.Total > 0 {
		pct = int(math.Min(100, math.Floor((paidTotal/snapshot.Reservation.Total)*100)))
		if remaining > 0 && pct > 99 {
			pct = 99
		}
	}

	todayISO := time.Now().Format("2006-01-02")
	overdue := !snapshot.Reservation.Delivered &&
		remaining > 0 &&
		snapshot.Reservation.Due != "" &&
		snapshot.Reservation.Due < todayISO

	status := "En curso"
	balanceLabel := "Saldo pendiente"
	if snapshot.Reservation.Delivered {
		status = "Entregado"
		balanceLabel = "Saldo liquidado"
	} else if remaining == 0 {
		status = "Pagado"
		balanceLabel = "Listo para entregar"
	} else if overdue {
		status = "Vencido"
	}

	due := formatSpanishDate(snapshot.Reservation.Due)
	if snapshot.Reservation.Delivered {
		due = "Ya entregado"
	} else if snapshot.Reservation.Due == "" {
		due = "Por coordinar"
	} else if overdue {
		due = fmt.Sprintf("%s (vencido)", due)
	}

	var brand PublicBrandDTO
	if snapshot.Brand != nil {
		brand = *snapshot.Brand
		brand.LogoURL = thumbnailURL(brand.LogoURL, 160)
	}
	view := publicReceiptView{
		Brand:         brand,
		Store:         snapshot.Store,
		StoreInitials: storeInitials(snapshot.Store),
		Client:        snapshot.Reservation.Client,
		ProductName:   snapshot.Product.Name,
		ProductImg:    snapshot.Product.Image,
		Status:        status,
		BalanceLabel:  balanceLabel,
		Total:         formatUSD(snapshot.Reservation.Total),
		Paid:          formatUSD(paidTotal),
		Remaining:     formatUSD(remaining),
		ProgressPct:   pct,
		Folio:         snapshot.Reservation.ID,
		Date:          formatSpanishDate(snapshot.Reservation.Date),
		Due:           due,
		Overdue:       overdue,
		Payments:      payments,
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

func formatSpanishDate(iso string) string {
	parsed, err := time.Parse("2006-01-02", strings.TrimSpace(iso))
	if err != nil {
		return iso
	}
	return fmt.Sprintf("%d %s %d", parsed.Day(), spanishShortMonths[parsed.Month()], parsed.Year())
}

func storeInitials(name string) string {
	words := strings.Fields(name)
	var out []rune
	for _, word := range words {
		for _, r := range word {
			if unicode.IsLetter(r) || unicode.IsDigit(r) {
				out = append(out, unicode.ToUpper(r))
				break
			}
		}
		if len(out) == 2 {
			break
		}
	}
	if len(out) == 0 {
		return "A"
	}
	return string(out)
}
