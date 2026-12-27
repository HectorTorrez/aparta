package store

import (
	"context"
	"errors"
	"strings"
	"time"

	"aparta/backend/internal/db"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository interface {
	GetStore(ctx context.Context, userID string) (StoreDTO, error)
	UpdateProfile(ctx context.Context, userID, owner, name string) error
	CreateClient(ctx context.Context, userID string, client ClientDTO) (ClientDTO, error)
	UpdateClient(ctx context.Context, userID, clientID string, input UpdateClientInput) (ClientDTO, error)
	CreateProduct(ctx context.Context, userID string, product ProductDTO) error
	UpdateProductStock(ctx context.Context, userID, productID string, stock int) error
	DeleteProduct(ctx context.Context, userID, productID string) error
	CreateReservation(ctx context.Context, userID string, res ReservationDTO) (ReservationDTO, error)
	RecordPayment(ctx context.Context, userID, reservationID string, payment PaymentDTO) (PaymentDTO, error)
	MarkDelivered(ctx context.Context, userID, reservationID, date string) error
	CancelReservation(ctx context.Context, userID, reservationID string) error
	GetOrCreatePublicToken(ctx context.Context, userID, reservationID, candidateToken string) (string, error)
	GetPublicSnapshot(ctx context.Context, token string) (PublicSnapshotDTO, error)
	RegisterPhoto(ctx context.Context, userID, filename string, maxPhotos int) error
	ListPhotos(ctx context.Context, userID string) ([]string, error)
}

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(pool *pgxpool.Pool) *PostgresRepository {
	return &PostgresRepository{pool: pool}
}

func (r *PostgresRepository) GetStore(ctx context.Context, userID string) (StoreDTO, error) {
	result := StoreDTO{
		Clients:      []ClientDTO{},
		Products:     []ProductDTO{},
		Reservations: []ReservationDTO{},
	}
	indexByID := map[string]int{}

	batch := &pgx.Batch{}
	batch.Queue(
		`SELECT store_name, owner FROM users WHERE id = $1`,
		userID,
	).QueryRow(func(row pgx.Row) error {
		return row.Scan(&result.Name, &result.Owner)
	})
	batch.Queue(
		`SELECT id, name, phone, created_at_date
		 FROM clients WHERE user_id = $1 ORDER BY created_at ASC`,
		userID,
	).Query(func(rows pgx.Rows) error {
		for rows.Next() {
			var c ClientDTO
			if err := rows.Scan(&c.ID, &c.Name, &c.Phone, &c.CreatedAt); err != nil {
				return err
			}
			result.Clients = append(result.Clients, c)
		}
		return rows.Err()
	})
	batch.Queue(
		`SELECT id, name, category, price::float8, image, images, stock
		 FROM products WHERE user_id = $1 ORDER BY created_at ASC`,
		userID,
	).Query(func(rows pgx.Rows) error {
		for rows.Next() {
			var p ProductDTO
			if err := rows.Scan(&p.ID, &p.Name, &p.Category, &p.Price, &p.Image, &p.Images, &p.Stock); err != nil {
				return err
			}
			if len(p.Images) == 0 && p.Image != "" {
				p.Images = []string{p.Image}
			}
			result.Products = append(result.Products, p)
		}
		return rows.Err()
	})
	batch.Queue(
		`SELECT id, client, phone, product_id, total::float8, date, due, delivered, delivered_at
		 FROM reservations WHERE user_id = $1 ORDER BY created_at DESC`,
		userID,
	).Query(func(rows pgx.Rows) error {
		for rows.Next() {
			res := ReservationDTO{Payments: []PaymentDTO{}}
			if err := rows.Scan(
				&res.ID, &res.Client, &res.Phone, &res.ProductID,
				&res.Total, &res.Date, &res.Due, &res.Delivered, &res.DeliveredAt,
			); err != nil {
				return err
			}
			indexByID[res.ID] = len(result.Reservations)
			result.Reservations = append(result.Reservations, res)
		}
		return rows.Err()
	})
	batch.Queue(
		`SELECT reservation_id, id, amount::float8, date
		 FROM payments WHERE user_id = $1 ORDER BY created_at ASC`,
		userID,
	).Query(func(rows pgx.Rows) error {
		for rows.Next() {
			var resID string
			var pay PaymentDTO
			if err := rows.Scan(&resID, &pay.ID, &pay.Amount, &pay.Date); err != nil {
				return err
			}
			if idx, ok := indexByID[resID]; ok {
				result.Reservations[idx].Payments = append(result.Reservations[idx].Payments, pay)
			}
		}
		return rows.Err()
	})

	err := r.pool.SendBatch(ctx, batch).Close()
	if errors.Is(err, pgx.ErrNoRows) {
		return StoreDTO{}, ErrUserNotFound
	}
	if err != nil {
		return StoreDTO{}, err
	}
	return result, nil
}

func (r *PostgresRepository) RegisterPhoto(ctx context.Context, userID, filename string, maxPhotos int) error {
	tag, err := r.pool.Exec(
		ctx,
		`INSERT INTO uploads (filename, user_id)
		 SELECT $1, $2::uuid
		 WHERE (SELECT COUNT(*) FROM uploads WHERE user_id = $2::uuid) < $3`,
		filename, userID, maxPhotos,
	)
	if db.IsForeignKeyViolation(err) {
		return ErrUserNotFound
	}
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrPhotoQuota
	}
	return nil
}

func (r *PostgresRepository) ListPhotos(ctx context.Context, userID string) ([]string, error) {
	rows, err := r.pool.Query(ctx, `SELECT filename FROM uploads WHERE user_id = $1`, userID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowTo[string])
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

func (r *PostgresRepository) CreateClient(ctx context.Context, userID string, client ClientDTO) (ClientDTO, error) {
	var phoneExists bool
	if err := r.pool.QueryRow(
		ctx,
		`SELECT EXISTS(SELECT 1 FROM clients WHERE user_id = $1 AND phone = $2)`,
		userID, client.Phone,
	).Scan(&phoneExists); err != nil {
		return ClientDTO{}, err
	}
	if phoneExists {
		return ClientDTO{}, ErrDuplicatePhone
	}

	_, err := r.pool.Exec(
		ctx,
		`INSERT INTO clients (id, user_id, name, phone, created_at_date)
		 VALUES ($1, $2, $3, $4, $5)`,
		client.ID, userID, client.Name, client.Phone, client.CreatedAt,
	)
	if err != nil {
		if db.IsUniqueViolation(err) {
			var duplicate bool
			if checkErr := r.pool.QueryRow(
				ctx,
				`SELECT EXISTS(SELECT 1 FROM clients WHERE user_id = $1 AND phone = $2)`,
				userID, client.Phone,
			).Scan(&duplicate); checkErr == nil && duplicate {
				return ClientDTO{}, ErrDuplicatePhone
			}
			return ClientDTO{}, ErrConflict
		}
		return ClientDTO{}, err
	}
	return client, nil
}

func (r *PostgresRepository) UpdateClient(ctx context.Context, userID, clientID string, input UpdateClientInput) (ClientDTO, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return ClientDTO{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var oldPhone, createdAt string
	err = tx.QueryRow(
		ctx,
		`SELECT phone, created_at_date FROM clients WHERE user_id = $1 AND id = $2 FOR UPDATE`,
		userID, clientID,
	).Scan(&oldPhone, &createdAt)

	if errors.Is(err, pgx.ErrNoRows) {
		if input.PreviousClient == "" {
			return ClientDTO{}, ErrClientNotFound
		}
		var duplicate bool
		if err := tx.QueryRow(
			ctx,
			`SELECT EXISTS(SELECT 1 FROM clients WHERE user_id = $1 AND phone = $2)`,
			userID, input.Phone,
		).Scan(&duplicate); err != nil {
			return ClientDTO{}, err
		}
		if duplicate {
			return ClientDTO{}, ErrDuplicatePhone
		}

		var earliestDate string
		err := tx.QueryRow(
			ctx,
			`SELECT COALESCE(MIN(date), '') FROM reservations
			 WHERE user_id = $1 AND phone = ''
			   AND LOWER(TRIM(REGEXP_REPLACE(client, '\s+', ' ', 'g'))) = LOWER($2)`,
			userID, input.PreviousClient,
		).Scan(&earliestDate)
		if err != nil {
			return ClientDTO{}, err
		}
		if earliestDate == "" {
			return ClientDTO{}, ErrClientNotFound
		}

		if _, err := tx.Exec(
			ctx,
			`INSERT INTO clients (id, user_id, name, phone, created_at_date)
			 VALUES ($1, $2, $3, $4, $5)`,
			clientID, userID, input.Name, input.Phone, earliestDate,
		); err != nil {
			if db.IsUniqueViolation(err) {
				return ClientDTO{}, ErrDuplicatePhone
			}
			return ClientDTO{}, err
		}

		if _, err := tx.Exec(
			ctx,
			`UPDATE reservations SET client = $1, phone = $2
			 WHERE user_id = $3 AND phone = ''
			   AND LOWER(TRIM(REGEXP_REPLACE(client, '\s+', ' ', 'g'))) = LOWER($4)`,
			input.Name, input.Phone, userID, input.PreviousClient,
		); err != nil {
			return ClientDTO{}, err
		}

		if err := tx.Commit(ctx); err != nil {
			return ClientDTO{}, err
		}
		return ClientDTO{
			ID:        clientID,
			Name:      input.Name,
			Phone:     input.Phone,
			CreatedAt: earliestDate,
		}, nil
	}
	if err != nil {
		return ClientDTO{}, err
	}

	if input.Phone != oldPhone {
		var duplicate bool
		if err := tx.QueryRow(
			ctx,
			`SELECT EXISTS(SELECT 1 FROM clients WHERE user_id = $1 AND phone = $2 AND id <> $3)`,
			userID, input.Phone, clientID,
		).Scan(&duplicate); err != nil {
			return ClientDTO{}, err
		}
		if duplicate {
			return ClientDTO{}, ErrDuplicatePhone
		}
	}

	if _, err := tx.Exec(
		ctx,
		`UPDATE clients SET name = $1, phone = $2, updated_at = NOW()
		 WHERE user_id = $3 AND id = $4`,
		input.Name, input.Phone, userID, clientID,
	); err != nil {
		if db.IsUniqueViolation(err) {
			return ClientDTO{}, ErrDuplicatePhone
		}
		return ClientDTO{}, err
	}

	if _, err := tx.Exec(
		ctx,
		`UPDATE reservations SET client = $1, phone = $2
		 WHERE user_id = $3 AND phone = $4`,
		input.Name, input.Phone, userID, oldPhone,
	); err != nil {
		return ClientDTO{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return ClientDTO{}, err
	}
	return ClientDTO{
		ID:        clientID,
		Name:      input.Name,
		Phone:     input.Phone,
		CreatedAt: createdAt,
	}, nil
}

func (r *PostgresRepository) CreateProduct(ctx context.Context, userID string, product ProductDTO) error {
	images := product.Images
	if len(images) == 0 && product.Image != "" {
		images = []string{product.Image}
	}
	_, err := r.pool.Exec(
		ctx,
		`INSERT INTO products (id, user_id, name, category, price, image, images, stock)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
		product.ID, userID, product.Name, product.Category, product.Price, product.Image, images, product.Stock,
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

	if res.Phone != "" {
		if _, err := tx.Exec(
			ctx,
			`INSERT INTO clients (id, user_id, name, phone, created_at_date)
			 VALUES ($1, $2, $3, $4, $5)
			 ON CONFLICT DO NOTHING`,
			"c-res-"+res.ID, userID, res.Client, res.Phone, res.Date,
		); err != nil {
			return ReservationDTO{}, err
		}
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
		`DELETE FROM reservation_public_links WHERE user_id = $1 AND reservation_id = $2`,
		userID, reservationID,
	); err != nil {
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

func (r *PostgresRepository) GetOrCreatePublicToken(ctx context.Context, userID, reservationID, candidateToken string) (string, error) {
	var exists bool
	if err := r.pool.QueryRow(
		ctx,
		`SELECT EXISTS(SELECT 1 FROM reservations WHERE user_id = $1 AND id = $2)`,
		userID, reservationID,
	).Scan(&exists); err != nil {
		return "", err
	}
	if !exists {
		return "", ErrReservationNotFound
	}

	var token string
	err := r.pool.QueryRow(
		ctx,
		`INSERT INTO reservation_public_links (token, user_id, reservation_id)
		 VALUES ($1, $2, $3)
		 ON CONFLICT (user_id, reservation_id) DO UPDATE SET reservation_id = EXCLUDED.reservation_id
		 RETURNING token`,
		candidateToken, userID, reservationID,
	).Scan(&token)
	if err != nil {
		return "", err
	}
	return token, nil
}

func (r *PostgresRepository) GetPublicSnapshot(ctx context.Context, token string) (PublicSnapshotDTO, error) {
	var userID string
	var storeName string
	var brand PublicBrandDTO
	var res PublicReservationDTO
	res.Payments = []PaymentDTO{}

	err := r.pool.QueryRow(
		ctx,
		`SELECT l.user_id, u.store_name, r.id, r.client, r.product_id, r.total::float8, r.date, r.due, r.delivered, r.delivered_at,
		        COALESCE(b.logo_url, ''), COALESCE(b.color, ''), COALESCE(b.message, '')
		 FROM reservation_public_links l
		 JOIN users u ON u.id = l.user_id
		 JOIN reservations r ON r.user_id = l.user_id AND r.id = l.reservation_id
		 LEFT JOIN store_brands b ON b.user_id = l.user_id
		 WHERE l.token = $1`,
		token,
	).Scan(
		&userID, &storeName, &res.ID, &res.Client, &res.ProductID,
		&res.Total, &res.Date, &res.Due, &res.Delivered, &res.DeliveredAt,
		&brand.LogoURL, &brand.Color, &brand.Message,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return PublicSnapshotDTO{}, ErrPublicLinkNotFound
		}
		return PublicSnapshotDTO{}, err
	}

	prod := PublicProductDTO{
		ID:    res.ProductID,
		Name:  "Producto apartado",
		Price: res.Total,
	}
	var prodImage string
	var prodImages []string
	err = r.pool.QueryRow(
		ctx,
		`SELECT id, name, category, price::float8, image, images
		 FROM products WHERE user_id = $1 AND id = $2`,
		userID, res.ProductID,
	).Scan(&prod.ID, &prod.Name, &prod.Category, &prod.Price, &prodImage, &prodImages)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return PublicSnapshotDTO{}, err
	}
	if strings.HasPrefix(prodImage, "http://") || strings.HasPrefix(prodImage, "https://") {
		prod.Image = prodImage
	}
	for _, uri := range prodImages {
		if strings.HasPrefix(uri, "http://") || strings.HasPrefix(uri, "https://") {
			prod.Images = append(prod.Images, uri)
		}
	}

	payRows, err := r.pool.Query(
		ctx,
		`SELECT id, amount::float8, date
		 FROM payments WHERE user_id = $1 AND reservation_id = $2
		 ORDER BY created_at ASC`,
		userID, res.ID,
	)
	if err != nil {
		return PublicSnapshotDTO{}, err
	}
	defer payRows.Close()

	for payRows.Next() {
		var p PaymentDTO
		if err := payRows.Scan(&p.ID, &p.Amount, &p.Date); err != nil {
			return PublicSnapshotDTO{}, err
		}
		res.Payments = append(res.Payments, p)
	}
	if err := payRows.Err(); err != nil {
		return PublicSnapshotDTO{}, err
	}

	var activeBrand *PublicBrandDTO
	if brand != (PublicBrandDTO{}) {
		activeBrand = &brand
	}
	return PublicSnapshotDTO{
		Brand:       activeBrand,
		Store:       storeName,
		Generated:   time.Now().UTC().Format(time.RFC3339),
		Reservation: res,
		Product:     prod,
	}, nil
}
