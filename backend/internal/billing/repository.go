package billing

import (
	"context"
	"errors"
	"time"

	"aparta/backend/internal/db"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository interface {
	FindSubscription(ctx context.Context, userID string) (Subscription, error)
	StartTrial(ctx context.Context, userID string, until time.Time) error
	CreateCheckout(ctx context.Context, checkout Checkout) error
	FindCheckout(ctx context.Context, id string) (Checkout, error)
	ApplyPayment(ctx context.Context, checkoutID, transactionID string, months int, now time.Time) error
	FindBrand(ctx context.Context, userID string) (BrandDTO, error)
	SaveBrand(ctx context.Context, userID string, brand BrandDTO) error
}

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(pool *pgxpool.Pool) *PostgresRepository {
	return &PostgresRepository{pool: pool}
}

func (r *PostgresRepository) FindSubscription(ctx context.Context, userID string) (Subscription, error) {
	var subscription Subscription
	err := r.pool.QueryRow(
		ctx,
		`SELECT pro_until, source FROM subscriptions WHERE user_id = $1`,
		userID,
	).Scan(&subscription.ProUntil, &subscription.Source)
	if errors.Is(err, pgx.ErrNoRows) {
		return Subscription{}, ErrNoSubscription
	}
	return subscription, err
}

func (r *PostgresRepository) StartTrial(ctx context.Context, userID string, until time.Time) error {
	tag, err := r.pool.Exec(
		ctx,
		`INSERT INTO subscriptions (user_id, pro_until, source)
		 VALUES ($1, $2, 'trial') ON CONFLICT (user_id) DO NOTHING`,
		userID, until,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrTrialUsed
	}
	return nil
}

func (r *PostgresRepository) CreateCheckout(ctx context.Context, checkout Checkout) error {
	_, err := r.pool.Exec(
		ctx,
		`INSERT INTO billing_checkouts (id, user_id, cycle, amount_cents, provider_link_id)
		 VALUES ($1, $2, $3, $4, $5)`,
		checkout.ID, checkout.UserID, checkout.Cycle, checkout.AmountCents, checkout.ProviderLinkID,
	)
	return err
}

func (r *PostgresRepository) FindCheckout(ctx context.Context, id string) (Checkout, error) {
	var checkout Checkout
	err := r.pool.QueryRow(
		ctx,
		`SELECT id, user_id::text, cycle, amount_cents, provider_link_id, paid_at IS NOT NULL
		 FROM billing_checkouts WHERE id = $1`,
		id,
	).Scan(
		&checkout.ID, &checkout.UserID, &checkout.Cycle,
		&checkout.AmountCents, &checkout.ProviderLinkID, &checkout.Paid,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Checkout{}, ErrCheckoutNotFound
	}
	return checkout, err
}

func (r *PostgresRepository) ApplyPayment(ctx context.Context, checkoutID, transactionID string, months int, now time.Time) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var userID string
	err = tx.QueryRow(
		ctx,
		`UPDATE billing_checkouts SET paid_at = $2, transaction_id = $3
		 WHERE id = $1 AND paid_at IS NULL
		 RETURNING user_id::text`,
		checkoutID, now, transactionID,
	).Scan(&userID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if db.IsUniqueViolation(err) {
		return ErrTransactionReused
	}
	if err != nil {
		return err
	}

	if _, err := tx.Exec(
		ctx,
		`INSERT INTO subscriptions (user_id, pro_until, source)
		 VALUES ($1, $2::timestamptz + make_interval(months => $3), 'paid')
		 ON CONFLICT (user_id) DO UPDATE SET
		   pro_until = GREATEST(subscriptions.pro_until, $2::timestamptz) + make_interval(months => $3),
		   source = 'paid',
		   updated_at = NOW()`,
		userID, now, months,
	); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *PostgresRepository) FindBrand(ctx context.Context, userID string) (BrandDTO, error) {
	var brand BrandDTO
	err := r.pool.QueryRow(
		ctx,
		`SELECT logo_url, color, message FROM store_brands WHERE user_id = $1`,
		userID,
	).Scan(&brand.LogoURL, &brand.Color, &brand.Message)
	if errors.Is(err, pgx.ErrNoRows) {
		return BrandDTO{}, nil
	}
	return brand, err
}

func (r *PostgresRepository) SaveBrand(ctx context.Context, userID string, brand BrandDTO) error {
	_, err := r.pool.Exec(
		ctx,
		`INSERT INTO store_brands (user_id, logo_url, color, message)
		 VALUES ($1, $2, $3, $4)
		 ON CONFLICT (user_id) DO UPDATE SET
		   logo_url = EXCLUDED.logo_url,
		   color = EXCLUDED.color,
		   message = EXCLUDED.message,
		   updated_at = NOW()`,
		userID, brand.LogoURL, brand.Color, brand.Message,
	)
	return err
}
