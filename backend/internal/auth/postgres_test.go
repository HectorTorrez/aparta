package auth

import (
	"context"
	"errors"
	"fmt"
	"os"
	"sync/atomic"
	"testing"
	"time"

	"aparta/backend/internal/db"
	"github.com/jackc/pgx/v5/pgxpool"
)

func postgresRepo(t *testing.T) (*PostgresRepository, *pgxpool.Pool) {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	pool, err := db.Connect(context.Background(), url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	return NewPostgresRepository(pool), pool
}

var uniqueNames atomic.Int64

func uniqueName(prefix string) string {
	return fmt.Sprintf("%s-%d-%d", prefix, time.Now().UnixNano(), uniqueNames.Add(1))
}

func TestAppleLinkDropsUnverifiedPassword(t *testing.T) {
	repo, _ := postgresRepo(t)
	ctx := context.Background()
	email, subject := uniqueName("victim")+"@aparta.sv", uniqueName("sub")
	attacker, err := repo.CreateUser(ctx, email, "attacker-hash", "Ana", "Tienda", "email")
	if err != nil {
		t.Fatal(err)
	}
	session := uniqueName("token")
	if err := repo.InsertRefreshToken(ctx, attacker.ID, session, time.Now().Add(time.Hour)); err != nil {
		t.Fatal(err)
	}

	linked, err := repo.UpsertAppleUser(ctx, subject, email, "Ana")
	if err != nil || linked.ID != attacker.ID {
		t.Fatalf("expected the same account, got %+v (%v)", linked, err)
	}
	if _, hash, err := repo.FindUserByEmail(ctx, email); err != nil || hash != nil {
		t.Fatalf("unverified password must be removed (%v)", err)
	}
	if _, err := repo.RotateRefreshToken(ctx, session, uniqueName("next"), time.Now().Add(time.Hour)); !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("previous sessions must end, got %v", err)
	}
	if again, err := repo.UpsertAppleUser(ctx, subject, "otro-"+email, "Ana"); err != nil || again.ID != linked.ID {
		t.Fatalf("subject must identify the account, got %+v (%v)", again, err)
	}
	if _, err := repo.UpsertAppleUser(ctx, uniqueName("other"), email, "Ana"); !errors.Is(err, ErrAppleVerification) {
		t.Fatalf("another Apple ID must not take the account, got %v", err)
	}
}

func TestAppleLinkKeepsVerifiedPassword(t *testing.T) {
	repo, _ := postgresRepo(t)
	ctx := context.Background()
	email, first, second := uniqueName("verified")+"@aparta.sv", uniqueName("reset"), uniqueName("reset")
	user, err := repo.CreateUser(ctx, email, "old", "Ana", "Tienda", "email")
	if err != nil {
		t.Fatal(err)
	}
	for _, token := range []string{first, second} {
		if err := repo.InsertPasswordReset(ctx, user.ID, token, time.Now().Add(time.Hour)); err != nil {
			t.Fatal(err)
		}
	}
	if err := repo.ConsumePasswordReset(ctx, first, "new"); err != nil {
		t.Fatal(err)
	}
	if err := repo.ConsumePasswordReset(ctx, second, "stolen"); !errors.Is(err, ErrInvalidResetToken) {
		t.Fatalf("other reset links must stop working, got %v", err)
	}
	if _, err := repo.UpsertAppleUser(ctx, uniqueName("sub"), email, "Ana"); err != nil {
		t.Fatal(err)
	}
	if _, hash, err := repo.FindUserByEmail(ctx, email); err != nil || hash == nil || *hash != "new" {
		t.Fatalf("verified password must survive (%v)", err)
	}
}

func TestReusedRefreshTokenEndsItsFamily(t *testing.T) {
	repo, pool := postgresRepo(t)
	ctx := context.Background()
	user, err := repo.CreateUser(ctx, uniqueName("family")+"@aparta.sv", "hash", "Ana", "Tienda", "email")
	if err != nil {
		t.Fatal(err)
	}
	later := time.Now().Add(time.Hour)
	first, second, other := uniqueName("a"), uniqueName("b"), uniqueName("c")
	for _, token := range []string{first, other} {
		if err := repo.InsertRefreshToken(ctx, user.ID, token, later); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := repo.RotateRefreshToken(ctx, first, second, later); err != nil {
		t.Fatal(err)
	}
	if _, err := repo.RotateRefreshToken(ctx, first, uniqueName("x"), later); !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("expected unauthorized, got %v", err)
	}
	third := uniqueName("d")
	if _, err := repo.RotateRefreshToken(ctx, second, third, later); err != nil {
		t.Fatalf("an immediate retry must not end the session: %v", err)
	}
	if _, err := pool.Exec(ctx, `UPDATE refresh_tokens SET revoked_at = NOW() - INTERVAL '5 minutes' WHERE token_hash = $1`, first); err != nil {
		t.Fatal(err)
	}
	if _, err := repo.RotateRefreshToken(ctx, first, uniqueName("y"), later); !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("expected unauthorized, got %v", err)
	}
	if _, err := repo.RotateRefreshToken(ctx, third, uniqueName("z"), later); !errors.Is(err, ErrUnauthorized) {
		t.Fatalf("a stolen family must end, got %v", err)
	}
	if _, err := repo.RotateRefreshToken(ctx, other, uniqueName("w"), later); err != nil {
		t.Fatalf("other devices must stay signed in: %v", err)
	}
	if err := repo.DeleteExpiredTokens(ctx); err != nil {
		t.Fatal(err)
	}
}
