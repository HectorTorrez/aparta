package billing

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"log/slog"
	"slices"
	"strings"
	"time"
	"unicode/utf8"
)

var brandColors = []string{"", "#144A3A", "#2C3E50", "#5B342E", "#3D3252", "#5A4624", "#1F4E5F"}

type LinkRequest struct {
	CheckoutID  string
	ProductName string
	AmountCents int
	RedirectURL string
	WebhookURL  string
}

type Link struct {
	ID         int64
	URL        string
	Productive bool
}

type PaymentProvider interface {
	CreateLink(ctx context.Context, request LinkRequest) (Link, error)
	FindApprovedPayment(ctx context.Context, linkID int64) (*Payment, error)
	ParseWebhook(body []byte, signature string) (Payment, error)
}

type Options struct {
	WebAppURL         string
	PublicBaseURL     string
	AllowTestPayments bool
}

type Service struct {
	repo     Repository
	provider PaymentProvider
	options  Options
	logger   *slog.Logger
	now      func() time.Time
}

func NewService(repo Repository, provider PaymentProvider, options Options, logger *slog.Logger) *Service {
	if logger == nil {
		logger = slog.Default()
	}
	return &Service{repo: repo, provider: provider, options: options, logger: logger, now: time.Now}
}

func (s *Service) Status(ctx context.Context, userID string) (StatusDTO, error) {
	status := StatusDTO{Plan: PlanFree, PaymentsEnabled: s.provider != nil}
	subscription, err := s.repo.FindSubscription(ctx, userID)
	if errors.Is(err, ErrNoSubscription) {
		status.TrialAvailable = true
		return status, nil
	}
	if err != nil {
		return StatusDTO{}, err
	}
	until := subscription.ProUntil.UTC().Format(time.RFC3339)
	status.ProUntil = &until
	if subscription.ProUntil.After(s.now()) {
		status.Plan = PlanPro
		status.OnTrial = subscription.Source == SourceTrial
	}
	return status, nil
}

func (s *Service) StartTrial(ctx context.Context, userID string) (StatusDTO, error) {
	if err := s.repo.StartTrial(ctx, userID, s.now().AddDate(0, 0, TrialDays)); err != nil {
		return StatusDTO{}, err
	}
	return s.Status(ctx, userID)
}

func (s *Service) CreateCheckout(ctx context.Context, userID, cycle string) (CheckoutDTO, error) {
	selected, ok := plans[cycle]
	if !ok {
		return CheckoutDTO{}, &ValidationError{Message: "Elige un plan mensual o anual."}
	}
	if s.provider == nil {
		return CheckoutDTO{}, ErrPaymentsDisabled
	}
	id, err := newCheckoutID()
	if err != nil {
		return CheckoutDTO{}, err
	}
	link, err := s.provider.CreateLink(ctx, LinkRequest{
		CheckoutID:  id,
		ProductName: selected.name,
		AmountCents: selected.amountCents,
		RedirectURL: s.options.WebAppURL + "/pro",
		WebhookURL:  s.options.PublicBaseURL + "/billing/webhooks/wompi",
	})
	if err != nil {
		return CheckoutDTO{}, err
	}
	if !link.Productive && !s.options.AllowTestPayments {
		s.logger.Error("payment link created in test mode while running in production")
		return CheckoutDTO{}, ErrPaymentsDisabled
	}
	if err := s.repo.CreateCheckout(ctx, Checkout{
		ID:             id,
		UserID:         userID,
		Cycle:          cycle,
		AmountCents:    selected.amountCents,
		ProviderLinkID: link.ID,
	}); err != nil {
		return CheckoutDTO{}, err
	}
	return CheckoutDTO{ID: id, URL: link.URL}, nil
}

func (s *Service) ConfirmCheckout(ctx context.Context, userID, checkoutID string) (ConfirmationDTO, error) {
	checkout, err := s.repo.FindCheckout(ctx, checkoutID)
	if err != nil {
		return ConfirmationDTO{}, err
	}
	if checkout.UserID != userID {
		return ConfirmationDTO{}, ErrCheckoutNotFound
	}
	paid := checkout.Paid
	if !paid {
		if s.provider == nil {
			return ConfirmationDTO{}, ErrPaymentsDisabled
		}
		payment, err := s.provider.FindApprovedPayment(ctx, checkout.ProviderLinkID)
		if err != nil {
			return ConfirmationDTO{}, err
		}
		if payment != nil {
			paid, err = s.applyPayment(ctx, checkout, *payment)
			if err != nil {
				return ConfirmationDTO{}, err
			}
		}
	}
	status, err := s.Status(ctx, userID)
	if err != nil {
		return ConfirmationDTO{}, err
	}
	return ConfirmationDTO{Paid: paid, Billing: status}, nil
}

func (s *Service) HandleWebhook(ctx context.Context, body []byte, signature string) error {
	if s.provider == nil {
		return ErrPaymentsDisabled
	}
	payment, err := s.provider.ParseWebhook(body, signature)
	if err != nil {
		return err
	}
	checkout, err := s.repo.FindCheckout(ctx, payment.CheckoutID)
	if errors.Is(err, ErrCheckoutNotFound) {
		s.logger.Warn("payment webhook for unknown checkout", "checkout_id", payment.CheckoutID, "transaction_id", payment.TransactionID)
		return nil
	}
	if err != nil {
		return err
	}
	_, err = s.applyPayment(ctx, checkout, payment)
	return err
}

func (s *Service) applyPayment(ctx context.Context, checkout Checkout, payment Payment) (bool, error) {
	accepted := payment.Approved &&
		payment.TransactionID != "" &&
		payment.AmountCents >= checkout.AmountCents &&
		(payment.Real || s.options.AllowTestPayments)
	if !accepted {
		s.logger.Warn(
			"payment not accepted",
			"checkout_id", checkout.ID,
			"transaction_id", payment.TransactionID,
			"approved", payment.Approved,
			"real", payment.Real,
			"amount_cents", payment.AmountCents,
		)
		return false, nil
	}
	selected, ok := plans[checkout.Cycle]
	if !ok {
		return false, errors.New("checkout has an unknown cycle")
	}
	if err := s.repo.ApplyPayment(ctx, checkout.ID, payment.TransactionID, selected.months, s.now()); err != nil {
		return false, err
	}
	return true, nil
}

func (s *Service) GetBrand(ctx context.Context, userID string) (BrandDTO, error) {
	return s.repo.FindBrand(ctx, userID)
}

func (s *Service) SaveBrand(ctx context.Context, userID string, brand BrandDTO) (BrandDTO, error) {
	status, err := s.Status(ctx, userID)
	if err != nil {
		return BrandDTO{}, err
	}
	if status.Plan != PlanPro {
		return BrandDTO{}, ErrProRequired
	}
	brand.LogoURL = strings.TrimSpace(brand.LogoURL)
	brand.Color = strings.TrimSpace(brand.Color)
	brand.Message = strings.Join(strings.Fields(brand.Message), " ")
	if !slices.Contains(brandColors, brand.Color) {
		return BrandDTO{}, &ValidationError{Message: "Elige uno de los colores disponibles."}
	}
	if utf8.RuneCountInString(brand.Message) > brandMessageMax {
		return BrandDTO{}, &ValidationError{Message: "Usa máximo 160 caracteres en el mensaje."}
	}
	if !validLogoURL(brand.LogoURL) {
		return BrandDTO{}, &ValidationError{Message: "Vuelve a subir tu logo."}
	}
	if err := s.repo.SaveBrand(ctx, userID, brand); err != nil {
		return BrandDTO{}, err
	}
	return brand, nil
}

func validLogoURL(value string) bool {
	if value == "" {
		return true
	}
	return len(value) <= brandLogoMax &&
		(strings.HasPrefix(value, "https://") || strings.HasPrefix(value, "http://"))
}

func newCheckoutID() (string, error) {
	raw := make([]byte, 16)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	return "pro-" + hex.EncodeToString(raw), nil
}
