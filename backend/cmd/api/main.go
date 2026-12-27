package main

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"aparta/backend/internal/auth"
	"aparta/backend/internal/billing"
	"aparta/backend/internal/config"
	"aparta/backend/internal/db"
	"aparta/backend/internal/httpx"
	"aparta/backend/internal/mail"
	"aparta/backend/internal/seed"
	"aparta/backend/internal/store"
)

const tokenCleanupInterval = 6 * time.Hour

func main() {
	cfg := config.Load()

	var logHandler slog.Handler
	if cfg.IsProduction() {
		logHandler = slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo})
	} else {
		logHandler = slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo})
	}
	logger := slog.New(logHandler)
	slog.SetDefault(logger)

	if err := cfg.Validate(); err != nil {
		logger.Error("invalid configuration", "error", err)
		os.Exit(1)
	}
	if !cfg.IsProduction() && cfg.UsingDefaultSecret() {
		logger.Warn("using default development JWT_SECRET; set JWT_SECRET before deploying")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	pool, err := db.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("database startup failed", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	if cfg.SeedDemo {
		if cfg.IsProduction() {
			logger.Warn("demo account with a public password is enabled in production; unset SEED_DEMO to disable it")
		}
		if err := seed.DemoAccount(ctx, pool, logger); err != nil {
			logger.Warn("demo account seed failed", "error", err)
		}
	}

	tokens := auth.NewTokenManager(cfg.JWTSecret, cfg.AccessTokenTTL, cfg.RefreshTokenTTL)
	appleVerifier := auth.NewAppleVerifier(cfg.AppleClientIDs)

	authRepo := auth.NewPostgresRepository(pool)
	authService := auth.NewService(authRepo, tokens, appleVerifier, logger, !cfg.IsProduction())
	configureAppleTokens(authService, cfg, logger)
	configurePasswordResetMail(authService, cfg, logger)
	authRateLimiter := httpx.NewRateLimiter(30, 15)
	authHandler := auth.NewHandler(authService, tokens, authRateLimiter, logger)

	storeRepo := store.NewPostgresRepository(pool)
	storeService := store.NewService(storeRepo)
	storeHandler := store.NewHandler(storeService, tokens, logger).WithMediaConfig(cfg.UploadDir, cfg.PublicBaseURL)

	authService.WithAccountPhotos(storeHandler)

	billingService := billing.NewService(
		billing.NewPostgresRepository(pool),
		paymentProvider(cfg, logger),
		billing.Options{
			WebAppURL:         cfg.WebAppURL,
			PublicBaseURL:     cfg.PublicBaseURL,
			AllowTestPayments: !cfg.IsProduction(),
		},
		logger,
	)
	billingHandler := billing.NewHandler(billingService, tokens, httpx.NewRateLimiter(10, 5), logger)

	mux := http.NewServeMux()
	authHandler.RegisterRoutes(mux)
	storeHandler.RegisterRoutes(mux)
	billingHandler.RegisterRoutes(mux)

	handler := httpx.Chain(
		mux,
		httpx.Recover(logger),
		httpx.RealIP(cfg.TrustedProxies),
		httpx.RequestID(),
		httpx.AccessLog(logger),
		httpx.SecurityHeaders(),
		httpx.CORS(cfg.AllowedOrigins),
		httpx.Compress(),
	)

	server := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           handler,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    1 << 20,
	}

	cleanupCtx, stopCleanup := context.WithCancel(context.Background())
	defer stopCleanup()
	go cleanExpiredTokens(cleanupCtx, authRepo, logger)

	go func() {
		logger.Info("aparta api listening", "addr", server.Addr, "env", cfg.Env)
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Error("server error", "error", err)
			os.Exit(1)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	logger.Info("shutting down server")
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		logger.Error("graceful shutdown error", "error", err)
	}
	authService.Wait()
}

func cleanExpiredTokens(ctx context.Context, repo *auth.PostgresRepository, logger *slog.Logger) {
	ticker := time.NewTicker(tokenCleanupInterval)
	defer ticker.Stop()
	for {
		if err := repo.DeleteExpiredTokens(ctx); err != nil && ctx.Err() == nil {
			logger.Error("expired token cleanup failed", "error", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func configureAppleTokens(service *auth.Service, cfg config.Config, logger *slog.Logger) {
	if !cfg.AppleTokensConfigured() {
		logger.Warn("apple token revocation disabled: set APPLE_TEAM_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY")
		return
	}
	client, err := auth.NewAppleRESTClient(auth.AppleCredentials{
		TeamID:        cfg.AppleTeamID,
		KeyID:         cfg.AppleKeyID,
		ClientID:      cfg.AppleTokenClientID,
		PrivateKeyPEM: cfg.ApplePrivateKey,
	})
	if err != nil {
		logger.Error("apple token client setup failed", "error", err)
		return
	}
	service.WithAppleTokens(client)
}

func configurePasswordResetMail(service *auth.Service, cfg config.Config, logger *slog.Logger) {
	if !cfg.MailConfigured() {
		logger.Warn("password reset email disabled: set RESEND_API_KEY and MAIL_FROM")
		return
	}
	mailer, err := mail.NewResendMailer(cfg.ResendAPIKey, cfg.MailFrom)
	if err != nil {
		logger.Error("resend mailer setup failed", "error", err)
		return
	}
	service.WithPasswordResetMailer(mailer, cfg.PasswordResetURL)
}

func paymentProvider(cfg config.Config, logger *slog.Logger) billing.PaymentProvider {
	if !cfg.PaymentsConfigured() {
		logger.Warn("web payments disabled: set WOMPI_CLIENT_ID, WOMPI_CLIENT_SECRET, WEB_APP_URL and PUBLIC_BASE_URL")
		return nil
	}
	return billing.NewWompiClient(cfg.WompiClientID, cfg.WompiClientSecret)
}
