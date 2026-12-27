package billing

import (
	"errors"
	"time"
)

const (
	PlanFree = "free"
	PlanPro  = "pro"

	SourceTrial = "trial"
	SourcePaid  = "paid"

	brandMessageMax = 160
	brandLogoMax    = 500
)

var (
	ErrCheckoutNotFound   = errors.New("checkout not found")
	ErrNoSubscription     = errors.New("subscription not found")
	ErrTrialUsed          = errors.New("trial already used")
	ErrPaymentsDisabled   = errors.New("payments are not configured")
	ErrProRequired        = errors.New("pro plan required")
	ErrInvalidSignature   = errors.New("invalid webhook signature")
	ErrTransactionReused  = errors.New("transaction already applied to another checkout")
	ErrInvalidWebhookBody = errors.New("invalid webhook body")
)

type ValidationError struct {
	Message string
}

func (e *ValidationError) Error() string {
	return e.Message
}

type Subscription struct {
	ProUntil time.Time
	Source   string
}

type Checkout struct {
	ID             string
	UserID         string
	Cycle          string
	AmountCents    int
	ProviderLinkID int64
	Paid           bool
}

type Payment struct {
	CheckoutID    string
	TransactionID string
	AmountCents   int
	Approved      bool
	Real          bool
}

type StatusDTO struct {
	Plan            string  `json:"plan"`
	ProUntil        *string `json:"proUntil"`
	OnTrial         bool    `json:"onTrial"`
	TrialAvailable  bool    `json:"trialAvailable"`
	PaymentsEnabled bool    `json:"paymentsEnabled"`
}

type CheckoutDTO struct {
	ID  string `json:"id"`
	URL string `json:"url"`
}

type ConfirmationDTO struct {
	Paid    bool      `json:"paid"`
	Billing StatusDTO `json:"billing"`
}

type BrandDTO struct {
	LogoURL string `json:"logoUrl"`
	Color   string `json:"color"`
	Message string `json:"message"`
}
