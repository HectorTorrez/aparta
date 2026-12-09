package auth

import (
	"context"
	"errors"
	"time"

	"aparta/backend/internal/db"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository interface {
	Ping(ctx context.Context) error
	CreateUser(ctx context.Context, email, passwordHash, owner, storeName, provider string) (UserDTO, error)
	FindUserByEmail(ctx context.Context, email string) (UserDTO, *string, error)
	FindUserByID(ctx context.Context, userID string) (UserDTO, error)
	UpsertAppleUser(ctx context.Context, email, owner string) (UserDTO, error)
	InsertRefreshToken(ctx context.Context, userID, tokenHash string, expiresAt time.Time) error
	RotateRefreshToken(ctx context.Context, oldTokenHash, newTokenHash string, newExpiresAt time.Time) (UserDTO, error)
	RevokeRefreshToken(ctx context.Context, tokenHash string) error
	RevokeAllUserRefreshTokens(ctx context.Context, userID string) error
	InsertPasswordReset(ctx context.Context, userID, tokenHash string, expiresAt time.Time) error
	ConsumePasswordReset(ctx context.Context, tokenHash, newPasswordHash string) error
	DeleteUser(ctx context.Context, userID string) error
	SetAppleRefreshToken(ctx context.Context, userID, refreshToken string) error
	FindAppleRefreshToken(ctx context.Context, userID string) (string, error)
}

type PostgresRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresRepository(pool *pgxpool.Pool) *PostgresRepository {
	return &PostgresRepository{pool: pool}
}

func (r *PostgresRepository) Ping(ctx context.Context) error {
	return r.pool.Ping(ctx)
}

func (r *PostgresRepository) CreateUser(ctx context.Context, email, passwordHash, owner, storeName, provider string) (UserDTO, error) {
	var user UserDTO
	err := r.pool.QueryRow(
		ctx,
		`INSERT INTO users (email, password_hash, owner, store_name, provider)
		 VALUES ($1, $2, $3, $4, $5)
		 RETURNING id::text, email, owner, store_name, provider`,
		email, passwordHash, owner, storeName, provider,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		if db.IsUniqueViolation(err) {
			return UserDTO{}, ErrEmailTaken
		}
		return UserDTO{}, err
	}
	return user, nil
}

func (r *PostgresRepository) FindUserByEmail(ctx context.Context, email string) (UserDTO, *string, error) {
	var user UserDTO
	var passwordHash *string
	err := r.pool.QueryRow(
		ctx,
		`SELECT id::text, email, owner, store_name, provider, password_hash
		 FROM users WHERE email = $1`,
		email,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider, &passwordHash)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return UserDTO{}, nil, ErrNotFound
		}
		return UserDTO{}, nil, err
	}
	return user, passwordHash, nil
}

func (r *PostgresRepository) FindUserByID(ctx context.Context, userID string) (UserDTO, error) {
	var user UserDTO
	err := r.pool.QueryRow(
		ctx,
		`SELECT id::text, email, owner, store_name, provider FROM users WHERE id = $1`,
		userID,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return UserDTO{}, ErrNotFound
		}
		return UserDTO{}, err
	}
	return user, nil
}

func (r *PostgresRepository) UpsertAppleUser(ctx context.Context, email, owner string) (UserDTO, error) {
	var user UserDTO
	err := r.pool.QueryRow(
		ctx,
		`INSERT INTO users (email, owner, store_name, provider)
		 VALUES ($1, $2, 'Mi tiendita', 'apple')
		 ON CONFLICT (email) DO UPDATE SET updated_at = NOW()
		 RETURNING id::text, email, owner, store_name, provider`,
		email, owner,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		return UserDTO{}, err
	}
	return user, nil
}

func (r *PostgresRepository) InsertRefreshToken(ctx context.Context, userID, tokenHash string, expiresAt time.Time) error {
	_, err := r.pool.Exec(
		ctx,
		`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
		userID, tokenHash, expiresAt,
	)
	return err
}

func (r *PostgresRepository) RotateRefreshToken(ctx context.Context, oldTokenHash, newTokenHash string, newExpiresAt time.Time) (UserDTO, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return UserDTO{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var userID string
	err = tx.QueryRow(
		ctx,
		`UPDATE refresh_tokens
		 SET revoked_at = NOW()
		 WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
		 RETURNING user_id::text`,
		oldTokenHash,
	).Scan(&userID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return UserDTO{}, ErrUnauthorized
		}
		return UserDTO{}, err
	}

	var user UserDTO
	err = tx.QueryRow(
		ctx,
		`SELECT id::text, email, owner, store_name, provider FROM users WHERE id = $1`,
		userID,
	).Scan(&user.ID, &user.Email, &user.Owner, &user.StoreName, &user.Provider)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return UserDTO{}, ErrUnauthorized
		}
		return UserDTO{}, err
	}

	if _, err := tx.Exec(
		ctx,
		`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
		user.ID, newTokenHash, newExpiresAt,
	); err != nil {
		return UserDTO{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return UserDTO{}, err
	}
	return user, nil
}

func (r *PostgresRepository) RevokeRefreshToken(ctx context.Context, tokenHash string) error {
	_, err := r.pool.Exec(
		ctx,
		`UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL`,
		tokenHash,
	)
	return err
}

func (r *PostgresRepository) RevokeAllUserRefreshTokens(ctx context.Context, userID string) error {
	_, err := r.pool.Exec(
		ctx,
		`UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
		userID,
	)
	return err
}

func (r *PostgresRepository) InsertPasswordReset(ctx context.Context, userID, tokenHash string, expiresAt time.Time) error {
	_, err := r.pool.Exec(
		ctx,
		`INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
		userID, tokenHash, expiresAt,
	)
	return err
}

func (r *PostgresRepository) ConsumePasswordReset(ctx context.Context, tokenHash, newPasswordHash string) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var userID string
	err = tx.QueryRow(
		ctx,
		`UPDATE password_resets
		 SET used_at = NOW()
		 WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
		 RETURNING user_id::text`,
		tokenHash,
	).Scan(&userID)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrInvalidResetToken
		}
		return err
	}

	if _, err := tx.Exec(
		ctx,
		`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
		newPasswordHash, userID,
	); err != nil {
		return err
	}

	if _, err := tx.Exec(
		ctx,
		`UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
		userID,
	); err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (r *PostgresRepository) DeleteUser(ctx context.Context, userID string) error {
	tag, err := r.pool.Exec(ctx, `DELETE FROM users WHERE id = $1`, userID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *PostgresRepository) SetAppleRefreshToken(ctx context.Context, userID, refreshToken string) error {
	_, err := r.pool.Exec(
		ctx,
		`UPDATE users SET apple_refresh_token = $2, updated_at = NOW() WHERE id = $1`,
		userID, refreshToken,
	)
	return err
}

func (r *PostgresRepository) FindAppleRefreshToken(ctx context.Context, userID string) (string, error) {
	var token *string
	err := r.pool.QueryRow(
		ctx,
		`SELECT apple_refresh_token FROM users WHERE id = $1`,
		userID,
	).Scan(&token)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", ErrNotFound
		}
		return "", err
	}
	if token == nil {
		return "", nil
	}
	return *token, nil
}
