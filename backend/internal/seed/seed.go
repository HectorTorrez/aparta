package seed

import (
	"context"
	"fmt"
	"log/slog"

	"aparta/backend/internal/auth"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	DemoEmail     = "demo@aparta.sv"
	DemoPassword  = "Aparta2026!"
	DemoOwner     = "Valeria"
	DemoStoreName = "Mi tiendita"
)

func DemoAccount(ctx context.Context, pool *pgxpool.Pool, logger *slog.Logger) error {
	if logger == nil {
		logger = slog.Default()
	}
	hash, err := auth.HashPassword(DemoPassword)
	if err != nil {
		return fmt.Errorf("hash demo password: %w", err)
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin demo seed: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(
		ctx,
		`INSERT INTO users (email, password_hash, owner, store_name, provider)
		 VALUES ($1, $2, $3, $4, 'email')
		 ON CONFLICT (email) DO NOTHING`,
		DemoEmail, hash, DemoOwner, DemoStoreName,
	); err != nil {
		return fmt.Errorf("insert demo user: %w", err)
	}

	var demoUserID string
	if err := tx.QueryRow(ctx, `SELECT id::text FROM users WHERE email = $1`, DemoEmail).Scan(&demoUserID); err != nil {
		return fmt.Errorf("load demo user id: %w", err)
	}

	var count int
	if err := tx.QueryRow(ctx, `SELECT COUNT(*) FROM products WHERE user_id = $1`, demoUserID).Scan(&count); err != nil {
		return fmt.Errorf("count demo products: %w", err)
	}
	if count == 0 {
		if err := seedCatalog(ctx, tx, demoUserID); err != nil {
			return err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit demo seed: %w", err)
	}
	logger.Info("demo account ready", "email", DemoEmail)
	return nil
}

func seedCatalog(ctx context.Context, tx pgx.Tx, userID string) error {
	products := []struct {
		id, name, category, image string
		price                     float64
		stock                     int
	}{
		{"p1", "Nike Air Force 1", "Tenis", "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=500&q=85", 120, 8},
		{"p2", "Bolso crossbody", "Accesorios", "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=500&q=85", 45, 12},
		{"p3", "Hoodie essential", "Ropa", "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=500&q=85", 55, 6},
		{"p4", "Adidas Samba", "Tenis", "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=500&q=85", 110, 5},
		{"p5", "Camisa de lino", "Ropa", "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=500&q=85", 38, 10},
		{"p6", "Pastel de celebración", "Postres", "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=85", 65, 4},
	}
	for _, p := range products {
		if _, err := tx.Exec(
			ctx,
			`INSERT INTO products (id, user_id, name, category, price, image, stock)
			 VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`,
			p.id, userID, p.name, p.category, p.price, p.image, p.stock,
		); err != nil {
			return fmt.Errorf("seed demo product %s: %w", p.id, err)
		}
	}

	reservations := []struct {
		id, client, phone, productID, date, due string
		total, firstPay                         float64
		payID                                   string
		delivered                               bool
	}{
		{"AP-1024", "María Fernández", "50370001234", "p1", "2026-11-06", "2026-11-20", 120, 60, "a", false},
		{"AP-1023", "Carlos Hernández", "50370005678", "p2", "2026-11-05", "2026-11-19", 45, 15, "b", false},
		{"AP-1022", "Ana Martínez", "50370009012", "p3", "2026-11-05", "2026-11-18", 55, 55, "c", false},
	}
	for _, r := range reservations {
		if r.phone != "" {
			if _, err := tx.Exec(
				ctx,
				`INSERT INTO clients (id, user_id, name, phone, created_at_date)
				 VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
				"c-"+r.phone, userID, r.client, r.phone, r.date,
			); err != nil {
				return fmt.Errorf("seed demo client %s: %w", r.phone, err)
			}
		}
		if _, err := tx.Exec(
			ctx,
			`INSERT INTO reservations (id, user_id, product_id, client, phone, total, date, due, delivered)
			 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING`,
			r.id, userID, r.productID, r.client, r.phone, r.total, r.date, r.due, r.delivered,
		); err != nil {
			return fmt.Errorf("seed demo reservation %s: %w", r.id, err)
		}
		if _, err := tx.Exec(
			ctx,
			`INSERT INTO payments (id, user_id, reservation_id, amount, date)
			 VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
			r.payID, userID, r.id, r.firstPay, r.date,
		); err != nil {
			return fmt.Errorf("seed demo payment %s: %w", r.payID, err)
		}
	}
	return nil
}
