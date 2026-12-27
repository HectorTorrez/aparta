package store

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"math"
	"net/url"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"aparta/backend/internal/auth"
)

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) GetStore(ctx context.Context, userID string) (StoreDTO, error) {
	return s.repo.GetStore(ctx, userID)
}

func (s *Service) UpdateProfile(ctx context.Context, userID string, input ProfileDTO) (ProfileDTO, error) {
	owner := strings.TrimSpace(input.Owner)
	name := strings.TrimSpace(input.Name)
	if owner == "" || name == "" {
		return ProfileDTO{}, &ValidationError{Message: "Completa ambos nombres."}
	}
	if tooLong(owner, auth.PersonNameMax) || tooLong(name, auth.StoreNameMax) {
		return ProfileDTO{}, &ValidationError{Message: "Usa máximo 80 caracteres en cada nombre."}
	}
	if err := s.repo.UpdateProfile(ctx, userID, owner, name); err != nil {
		return ProfileDTO{}, err
	}
	return ProfileDTO{Owner: owner, Name: name}, nil
}

func (s *Service) CreateClient(ctx context.Context, userID string, client ClientDTO) (ClientDTO, error) {
	client.ID = strings.TrimSpace(client.ID)
	client.Name = strings.Join(strings.Fields(client.Name), " ")
	client.Phone = digitsOnly(client.Phone)
	client.CreatedAt = strings.TrimSpace(client.CreatedAt)

	if client.ID == "" {
		return ClientDTO{}, &ValidationError{Message: "Falta el identificador del cliente."}
	}
	if tooLong(client.ID, identifierMax) || !validOptionalDate(client.CreatedAt) {
		return ClientDTO{}, &ValidationError{Message: "Datos del cliente inválidos."}
	}
	if err := validateClientNameAndPhone(client.Name, client.Phone); err != nil {
		return ClientDTO{}, err
	}
	return s.repo.CreateClient(ctx, userID, client)
}

func (s *Service) UpdateClient(ctx context.Context, userID, clientID string, input UpdateClientInput) (ClientDTO, error) {
	clientID = strings.TrimSpace(clientID)
	input.Name = strings.Join(strings.Fields(input.Name), " ")
	input.Phone = digitsOnly(input.Phone)
	input.PreviousClient = strings.Join(strings.Fields(input.PreviousClient), " ")

	if clientID == "" || tooLong(clientID, identifierMax) {
		return ClientDTO{}, &ValidationError{Message: "Falta el identificador del cliente."}
	}
	if err := validateClientNameAndPhone(input.Name, input.Phone); err != nil {
		return ClientDTO{}, err
	}
	return s.repo.UpdateClient(ctx, userID, clientID, input)
}

func (s *Service) CreateProduct(ctx context.Context, userID string, product ProductDTO) (ProductDTO, error) {
	product.ID = strings.TrimSpace(product.ID)
	product.Name = strings.TrimSpace(product.Name)
	product.Category = strings.TrimSpace(product.Category)
	product.Image = strings.TrimSpace(product.Image)
	cleanedImages := make([]string, 0, len(product.Images)+1)
	seenImages := map[string]struct{}{}
	addImage := func(raw string) {
		uri := strings.TrimSpace(raw)
		if uri == "" {
			return
		}
		if _, exists := seenImages[uri]; exists {
			return
		}
		seenImages[uri] = struct{}{}
		cleanedImages = append(cleanedImages, uri)
	}
	if product.Image != "" {
		addImage(product.Image)
	}
	for _, img := range product.Images {
		addImage(img)
	}
	if len(cleanedImages) > productImagesMax {
		return ProductDTO{}, &ValidationError{Message: "Puedes agregar máximo 3 fotos por producto."}
	}
	if len(cleanedImages) > 0 {
		product.Image = cleanedImages[0]
		product.Images = cleanedImages
	} else {
		product.Images = nil
	}
	if product.Category == "" {
		product.Category = "Otros"
	}
	if !isFinite(product.Price) {
		return ProductDTO{}, &ValidationError{Message: "Completa todos los campos del producto."}
	}
	product.Price = roundCents(product.Price)

	if product.ID == "" || product.Name == "" || product.Price <= 0 || product.Stock < 1 || product.Image == "" {
		return ProductDTO{}, &ValidationError{Message: "Completa todos los campos del producto."}
	}
	if tooLong(product.ID, identifierMax) {
		return ProductDTO{}, &ValidationError{Message: "Datos del producto inválidos."}
	}
	if slices.ContainsFunc(cleanedImages, invalidImageURL) {
		return ProductDTO{}, &ValidationError{Message: "Vuelve a subir las fotos del producto."}
	}
	if product.Stock > stockMax {
		return ProductDTO{}, &ValidationError{Message: "La cantidad disponible no puede superar 99,999."}
	}
	if tooLong(product.Name, productNameMax) || tooLong(product.Category, categoryMax) {
		return ProductDTO{}, &ValidationError{Message: "El nombre o la categoría del producto es demasiado largo."}
	}
	if product.Price > priceMax {
		return ProductDTO{}, &ValidationError{Message: "El precio no puede superar $999,999.99."}
	}
	if err := s.repo.CreateProduct(ctx, userID, product); err != nil {
		return ProductDTO{}, err
	}
	return product, nil
}

func (s *Service) UpdateProductStock(ctx context.Context, userID, productID string, stock int) (int, error) {
	if stock < 0 || stock > stockMax {
		return 0, &ValidationError{Message: "Cantidad de stock inválida."}
	}
	if err := s.repo.UpdateProductStock(ctx, userID, productID, stock); err != nil {
		return 0, err
	}
	return stock, nil
}

func (s *Service) DeleteProduct(ctx context.Context, userID, productID string) error {
	return s.repo.DeleteProduct(ctx, userID, productID)
}

func (s *Service) CreateReservation(ctx context.Context, userID string, res ReservationDTO) (ReservationDTO, error) {
	res.ID = strings.TrimSpace(res.ID)
	res.Client = strings.Join(strings.Fields(res.Client), " ")
	res.Phone = digitsOnly(res.Phone)
	res.ProductID = strings.TrimSpace(res.ProductID)
	res.Date = strings.TrimSpace(res.Date)
	res.Due = strings.TrimSpace(res.Due)

	if res.ID == "" || res.Client == "" || res.ProductID == "" {
		return ReservationDTO{}, &ValidationError{Message: "Faltan datos para crear el apartado."}
	}
	if tooLong(res.Client, auth.PersonNameMax) {
		return ReservationDTO{}, &ValidationError{Message: "Usa máximo 80 caracteres en el nombre del cliente."}
	}

	if tooLong(res.ID, identifierMax) || len(res.Phone) > phoneMaxDigits || len(res.Payments) > initialPayments ||
		!validDate(res.Date) || !validOptionalDate(res.Due) {
		return ReservationDTO{}, &ValidationError{Message: "Datos del apartado inválidos."}
	}

	cleanedPayments := make([]PaymentDTO, 0, len(res.Payments))
	for _, pay := range res.Payments {
		if !isFinite(pay.Amount) || pay.Amount <= 0 {
			continue
		}
		amount := roundCents(pay.Amount)
		if amount <= 0 {
			continue
		}
		pay.ID = strings.TrimSpace(pay.ID)
		pay.Date = strings.TrimSpace(pay.Date)
		if pay.ID == "" || tooLong(pay.ID, identifierMax) || !validDate(pay.Date) {
			return ReservationDTO{}, &ValidationError{Message: "Datos del abono inválidos."}
		}
		pay.Amount = amount
		cleanedPayments = append(cleanedPayments, pay)
	}
	res.Payments = cleanedPayments

	return s.repo.CreateReservation(ctx, userID, res)
}

func (s *Service) RecordPayment(ctx context.Context, userID, reservationID string, payment PaymentDTO) (PaymentDTO, error) {
	payment.ID = strings.TrimSpace(payment.ID)
	payment.Date = strings.TrimSpace(payment.Date)
	if !isFinite(payment.Amount) {
		return PaymentDTO{}, &ValidationError{Message: "Datos del abono inválidos."}
	}
	payment.Amount = roundCents(payment.Amount)
	if payment.ID == "" || tooLong(payment.ID, identifierMax) || payment.Amount <= 0 || !validDate(payment.Date) {
		return PaymentDTO{}, &ValidationError{Message: "Datos del abono inválidos."}
	}
	return s.repo.RecordPayment(ctx, userID, reservationID, payment)
}

func (s *Service) MarkDelivered(ctx context.Context, userID, reservationID, date string) error {
	date = strings.TrimSpace(date)
	if !validOptionalDate(date) {
		return &ValidationError{Message: "Datos de entrega inválidos."}
	}
	return s.repo.MarkDelivered(ctx, userID, reservationID, date)
}

func (s *Service) CancelReservation(ctx context.Context, userID, reservationID string) error {
	return s.repo.CancelReservation(ctx, userID, reservationID)
}

func (s *Service) RegisterPhoto(ctx context.Context, userID, filename string) error {
	return s.repo.RegisterPhoto(ctx, userID, filename, maxPhotosPerUser)
}

func (s *Service) ListPhotos(ctx context.Context, userID string) ([]string, error) {
	return s.repo.ListPhotos(ctx, userID)
}

func validDate(value string) bool {
	_, err := time.Parse(time.DateOnly, value)
	return err == nil
}

func validOptionalDate(value string) bool {
	return value == "" || validDate(value)
}

func invalidImageURL(value string) bool {
	parsed, err := url.Parse(value)
	return err != nil || len(value) > imageURLMax || parsed.Host == "" ||
		parsed.Scheme != "https" && parsed.Scheme != "http"
}

func tooLong(value string, max int) bool {
	return utf8.RuneCountInString(value) > max
}

func isFinite(v float64) bool {
	return !math.IsNaN(v) && !math.IsInf(v, 0)
}

func roundCents(v float64) float64 {
	return math.Round(v*100) / 100
}

func digitsOnly(raw string) string {
	var b strings.Builder
	for _, r := range raw {
		if r >= '0' && r <= '9' {
			b.WriteRune(r)
		}
	}
	return b.String()
}

func validateClientNameAndPhone(name, phone string) error {
	if name == "" {
		return &ValidationError{Message: "Escribe el nombre del cliente."}
	}
	if utf8.RuneCountInString(name) < 2 {
		return &ValidationError{Message: "El nombre debe tener al menos 2 caracteres."}
	}
	if tooLong(name, auth.PersonNameMax) {
		return &ValidationError{Message: "Usa máximo 80 caracteres en el nombre del cliente."}
	}
	if phone == "" {
		return &ValidationError{Message: "Escribe el número de teléfono del cliente."}
	}
	if len(phone) < phoneMinDigits || len(phone) > phoneMaxDigits {
		return &ValidationError{Message: "Escribe un número de WhatsApp válido (incluyendo código de país)."}
	}
	return nil
}

func (s *Service) CreatePublicLink(ctx context.Context, userID, reservationID string) (string, error) {
	id := strings.TrimSpace(reservationID)
	if id == "" {
		return "", &ValidationError{Message: "Falta el identificador del apartado."}
	}
	raw := make([]byte, 24)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	candidate := base64.RawURLEncoding.EncodeToString(raw)
	return s.repo.GetOrCreatePublicToken(ctx, userID, id, candidate)
}

func (s *Service) GetPublicSnapshot(ctx context.Context, token string) (PublicSnapshotDTO, error) {
	trimmed := strings.TrimSpace(token)
	if trimmed == "" || len(trimmed) > 128 {
		return PublicSnapshotDTO{}, ErrPublicLinkNotFound
	}
	return s.repo.GetPublicSnapshot(ctx, trimmed)
}
