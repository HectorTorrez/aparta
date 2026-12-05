package store

import "errors"

const (
	productNameMax = 120
	categoryMax    = 40
	priceMax       = 999999.99
)

var (
	ErrUserNotFound        = errors.New("user not found")
	ErrProductNotFound     = errors.New("product not found")
	ErrReservationNotFound = errors.New("reservation not found")
	ErrOutOfStock          = errors.New("product out of stock")
	ErrConflict            = errors.New("resource already exists")
	ErrOverpayment         = errors.New("payment exceeds remaining balance")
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
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Category string  `json:"category"`
	Price    float64 `json:"price"`
	Image    string  `json:"image"`
	Stock    int     `json:"stock"`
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

type StoreDTO struct {
	Name         string           `json:"name"`
	Owner        string           `json:"owner"`
	Products     []ProductDTO     `json:"products"`
	Reservations []ReservationDTO `json:"reservations"`
}
