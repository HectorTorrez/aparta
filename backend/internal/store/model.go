package store

import "errors"

const (
	productNameMax   = 120
	categoryMax      = 40
	priceMax         = 999999.99
	productImagesMax = 3
	phoneMinDigits   = 8
	phoneMaxDigits   = 15
	stockMax         = 99999
	identifierMax    = 128
	imageURLMax      = 2048
	initialPayments  = 50
)

var (
	ErrUserNotFound        = errors.New("user not found")
	ErrProductNotFound     = errors.New("product not found")
	ErrClientNotFound      = errors.New("client not found")
	ErrReservationNotFound = errors.New("reservation not found")
	ErrOutOfStock          = errors.New("product out of stock")
	ErrConflict            = errors.New("resource already exists")
	ErrDuplicatePhone      = errors.New("client phone already exists")
	ErrOverpayment         = errors.New("payment exceeds remaining balance")
	ErrPhotoQuota          = errors.New("photo quota reached")
	ErrPublicLinkNotFound  = errors.New("public link not found")
)

type ValidationError struct {
	Message string
}

func (e *ValidationError) Error() string {
	return e.Message
}

type ProfileDTO struct {
	Owner string `json:"owner"`
	Name  string `json:"name"`
}

type ProductDTO struct {
	ID       string   `json:"id"`
	Name     string   `json:"name"`
	Category string   `json:"category"`
	Price    float64  `json:"price"`
	Image    string   `json:"image"`
	Images   []string `json:"images,omitempty"`
	Stock    int      `json:"stock"`
}

type PaymentDTO struct {
	ID     string  `json:"id"`
	Amount float64 `json:"amount"`
	Date   string  `json:"date"`
}

type ReservationDTO struct {
	ID          string       `json:"id"`
	Client      string       `json:"client"`
	Phone       string       `json:"phone"`
	ProductID   string       `json:"productId"`
	Total       float64      `json:"total"`
	Payments    []PaymentDTO `json:"payments"`
	Date        string       `json:"date"`
	Due         string       `json:"due"`
	Delivered   bool         `json:"delivered,omitempty"`
	DeliveredAt string       `json:"deliveredAt,omitempty"`
}

type ClientDTO struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Phone     string `json:"phone"`
	CreatedAt string `json:"createdAt"`
}

type UpdateClientInput struct {
	Name           string `json:"name"`
	Phone          string `json:"phone"`
	PreviousClient string `json:"previousClient,omitempty"`
}

type StoreDTO struct {
	Name         string           `json:"name"`
	Owner        string           `json:"owner"`
	Clients      []ClientDTO      `json:"clients"`
	Products     []ProductDTO     `json:"products"`
	Reservations []ReservationDTO `json:"reservations"`
}

type PublicReservationDTO struct {
	ID          string       `json:"id"`
	Client      string       `json:"client"`
	ProductID   string       `json:"productId"`
	Total       float64      `json:"total"`
	Payments    []PaymentDTO `json:"payments"`
	Date        string       `json:"date"`
	Due         string       `json:"due"`
	Delivered   bool         `json:"delivered,omitempty"`
	DeliveredAt string       `json:"deliveredAt,omitempty"`
}

type PublicProductDTO struct {
	ID       string   `json:"id"`
	Name     string   `json:"name"`
	Category string   `json:"category"`
	Price    float64  `json:"price"`
	Image    string   `json:"image"`
	Images   []string `json:"images,omitempty"`
}

type PublicBrandDTO struct {
	LogoURL string `json:"logoUrl,omitempty"`
	Color   string `json:"color,omitempty"`
	Message string `json:"message,omitempty"`
}

type PublicSnapshotDTO struct {
	Brand       *PublicBrandDTO      `json:"brand,omitempty"`
	Store       string               `json:"store"`
	Generated   string               `json:"generated"`
	Reservation PublicReservationDTO `json:"reservation"`
	Product     PublicProductDTO     `json:"product"`
}
