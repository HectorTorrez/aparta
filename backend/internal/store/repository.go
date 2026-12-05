package store

import (
	"context"
	"errors"

	"aparta/backend/internal/db"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository interface {
	GetStore(ctx context.Context, userID string) (StoreDTO, error)
	UpdateProfile(ctx context.Context, userID, owner, name string) error
	CreateProduct(ctx context.Context, userID string, product ProductDTO) error
	UpdateProductStock(ctx context.Context, userID, productID string, stock int) error
	DeleteProduct(ctx context.Context, userID, productID string) error
	CreateReservation(ctx context.Context, userID string, res ReservationDTO) (ReservationDTO, error)
	RecordPayment(ctx context.Context, userID, reservationID string, payment PaymentDTO) (PaymentDTO, error)
	MarkDelivered(ctx context.Context, userID, reservationID, date string) error
	CancelReservation(ctx context.Context, userID, reservationID string) error
}

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(pool *pgxpool.Pool) *PostgresRepository {
	return &PostgresRepository{pool: pool}
}

func (r *PostgresRepository) GetStore(ctx context.Context, userID string) (StoreDTO, error) {
	result := StoreDTO{
		Products:     []ProductDTO{},
		Reservations: []ReservationDTO{},
	}

	err := r.pool.QueryRow(
		ctx,
		`SELECT store_name, owner FROM users WHERE id = $1`,
		userID,
	).Scan(&result.Name, &result.Owner)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return StoreDTO{}, ErrUserNotFound
		}
		return StoreDTO{}, err
	}

	prodRows, err := r.pool.Query(
		ctx,
		`SELECT id, name, category, price::float8, image, stock
		 FROM products WHERE user_id = $1 ORDER BY created_at ASC`,
		userID,
	)
	if err != nil {
		return StoreDTO{}, err
	}
	defer prodRows.Close()

	for prodRows.Next() {
		var p ProductDTO
		if err := prodRows.Scan(&p.ID, &p.Name, &p.Category, &p.Price, &p.Image, &p.Stock); err != nil {
			return StoreDTO{}, err
		}
		result.Products = append(result.Products, p)
	}
	if err := prodRows.Err(); err != nil {
		return StoreDTO{}, err
	}

	resRows, err := r.pool.Query(
		ctx,
		`SELECT id, client, phone, product_id, total::float8, date, due, delivered, delivered_at
		 FROM reservations WHERE user_id = $1 ORDER BY created_at DESC`,
		userID,
	)
	if err != nil {
		return StoreDTO{}, err
	}
	defer resRows.Close()

	indexByID := map[string]int{}
	for resRows.Next() {
		var res ReservationDTO
		res.Payments = []PaymentDTO{}
		if err := resRows.Scan(
			&res.ID, &res.Client, &res.Phone, &res.ProductID,
			&res.Total, &res.Date, &res.Due, &res.Delivered, &res.DeliveredAt,
		); err != nil {
			return StoreDTO{}, err
		}
		indexByID[res.ID] = len(result.Reservations)
		result.Reservations = append(result.Reservations, res)
	}
	if err := resRows.Err(); err != nil {
		return StoreDTO{}, err
	}

	if len(result.Reservations) > 0 {
		payRows, err := r.pool.Query(
			ctx,
			`SELECT reservation_id, id, amount::float8, date
			 FROM payments WHERE user_id = $1 ORDER BY created_at ASC`,
			userID,
		)
		if err != nil {
			return StoreDTO{}, err
		}
		defer payRows.Close()

		for payRows.Next() {
			var resID string
			var pay PaymentDTO
			if err := payRows.Scan(&resID, &pay.ID, &pay.Amount, &pay.Date); err != nil {
				return StoreDTO{}, err
			}
			if idx, ok := indexByID[resID]; ok {
				result.Reservations[idx].Payments = append(result.Reservations[idx].Payments, pay)
			}
		}
		if err := payRows.Err(); err != nil {
			return StoreDTO{}, err
		}
	}

	return result, nil
}

func (r *PostgresRepository) UpdateProfile(ctx context.Context, userID, owner, name string) error {
	tag, err := r.pool.Exec(
		ctx,
		`UPDATE users SET owner = $1, store_name = $2, updated_at = NOW() WHERE id = $3`,
		owner, name, userID,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrUserNotFound
	}
	return nil
}

func (r *PostgresRepository) CreateProduct(ctx context.Context, userID string, product ProductDTO) error {
	_, err := r.pool.Exec(
		ctx,
		`INSERT INTO products (id, user_id, name, category, price, image, stock)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
		product.ID, userID, product.Name, product.Category, product.Price, product.Image, product.Stock,
	)
	if err != nil {
		if db.IsUniqueViolation(err) {
			return ErrConflict
		}
		return err
	}
	return nil
}

func (r *PostgresRepository) UpdateProductStock(ctx context.Context, userID, productID string, stock int) error {
	tag, err := r.pool.Exec(
		ctx,
		`UPDATE products SET stock = $1 WHERE user_id = $2 AND id = $3`,
		stock, userID, productID,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrProductNotFound
	}
	return nil
}

func (r *PostgresRepository) DeleteProduct(ctx context.Context, userID, productID string) error {
	tag, err := r.pool.Exec(
		ctx,
		`DELETE FROM products WHERE user_id = $1 AND id = $2`,
		userID, productID,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrProductNotFound
	}
	return nil
}

func (r *PostgresRepository) CreateReservation(ctx context.Context, userID string, res ReservationDTO) (ReservationDTO, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return ReservationDTO{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var stock int
	var price float64
	err = tx.QueryRow(
		ctx,
		`SELECT stock, price::float8 FROM products WHERE user_id = $1 AND id = $2 FOR UPDATE`,
		userID, res.ProductID,
	).Scan(&stock, &price)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ReservationDTO{}, ErrProductNotFound
		}
		return ReservationDTO{}, err
	}
	if stock <= 0 {
		return ReservationDTO{}, ErrOutOfStock
	}

	total := roundCents(price)
	var initialPaid float64
	for _, pay := range res.Payments {
		initialPaid = roundCents(initialPaid + pay.Amount)
	}
	if initialPaid > total {
		return ReservationDTO{}, ErrOverpayment
	}

	if _, err := tx.Exec(
		ctx,
		`UPDATE products SET stock = stock - 1 WHERE user_id = $1 AND id = $2`,
		userID, res.ProductID,
	); err != nil {
		return ReservationDTO{}, err
	}

	if _, err := tx.Exec(
		ctx,
		`INSERT INTO reservations (id, user_id, product_id, client, phone, total, date, due, delivered)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE)`,
		res.ID, userID, res.ProductID, res.Client, res.Phone, total, res.Date, res.Due,
	); err != nil {
		if db.IsUniqueViolation(err) {
			return ReservationDTO{}, ErrConflict
		}
		return ReservationDTO{}, err
	}

	for _, pay := range res.Payments {
		if _, err := tx.Exec(
			ctx,
			`INSERT INTO payments (id, user_id, reservation_id, amount, date)
			 VALUES ($1, $2, $3, $4, $5)`,
			pay.ID, userID, res.ID, pay.Amount, pay.Date,
		); err != nil {
			if db.IsUniqueViolation(err) {
				return ReservationDTO{}, ErrConflict
			}
			return ReservationDTO{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return ReservationDTO{}, err
	}
	res.Total = total
	return res, nil
}

func (r *PostgresRepository) RecordPayment(ctx context.Context, userID, reservationID string, payment PaymentDTO) (PaymentDTO, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return PaymentDTO{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var total float64
	err = tx.QueryRow(
		ctx,
		`SELECT total::float8 FROM reservations WHERE user_id = $1 AND id = $2 FOR UPDATE`,
		userID, reservationID,
	).Scan(&total)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return PaymentDTO{}, ErrReservationNotFound
		}
		return PaymentDTO{}, err
	}

	var paidSoFar float64
	err = tx.QueryRow(
		ctx,
		`SELECT COALESCE(SUM(amount)::float8, 0) FROM payments WHERE user_id = $1 AND reservation_id = $2`,
		userID, reservationID,
	).Scan(&paidSoFar)
	if err != nil {
		return PaymentDTO{}, err
	}

	remaining := roundCents(total - paidSoFar)
	if payment.Amount > remaining {
		return PaymentDTO{}, ErrOverpayment
	}

	if _, err := tx.Exec(
		ctx,
		`INSERT INTO payments (id, user_id, reservation_id, amount, date)
		 VALUES ($1, $2, $3, $4, $5)`,
		payment.ID, userID, reservationID, payment.Amount, payment.Date,
	); err != nil {
		if db.IsUniqueViolation(err) {
			return PaymentDTO{}, ErrConflict
		}
		return PaymentDTO{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return PaymentDTO{}, err
	}
	return payment, nil
}

func (r *PostgresRepository) MarkDelivered(ctx context.Context, userID, reservationID, date string) error {
	tag, err := r.pool.Exec(
		ctx,
		`UPDATE reservations
		 SET delivered_at = CASE WHEN delivered THEN delivered_at ELSE COALESCE(NULLIF($3, ''), TO_CHAR(NOW(), 'YYYY-MM-DD')) END,
		     delivered = TRUE
		 WHERE user_id = $1 AND id = $2`,
		userID, reservationID, date,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrReservationNotFound
	}
	return nil
}

func (r *PostgresRepository) CancelReservation(ctx context.Context, userID, reservationID string) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var productID string
	var delivered bool
	err = tx.QueryRow(
		ctx,
		`SELECT product_id, delivered FROM reservations WHERE user_id = $1 AND id = $2 FOR UPDATE`,
		userID, reservationID,
	).Scan(&productID, &delivered)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrReservationNotFound
		}
		return err
	}

	if _, err := tx.Exec(
		ctx,
		`DELETE FROM reservations WHERE user_id = $1 AND id = $2`,
		userID, reservationID,
	); err != nil {
		return err
	}

	if !delivered {
		if _, err := tx.Exec(
			ctx,
			`UPDATE products SET stock = stock + 1 WHERE user_id = $1 AND id = $2`,
			userID, productID,
		); err != nil {
			return err
		}
	}

	return tx.Commit(ctx)
}
