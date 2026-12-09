package auth

import (
	"context"
	"crypto/ecdsa"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	appleTokenURL  = "https://appleid.apple.com/auth/token"
	appleRevokeURL = "https://appleid.apple.com/auth/revoke"
	appleAudience  = "https://appleid.apple.com"
)

type AppleTokenClient interface {
	ExchangeCode(ctx context.Context, authorizationCode string) (string, error)
	RevokeRefreshToken(ctx context.Context, refreshToken string) error
}

type AppleCredentials struct {
	TeamID        string
	KeyID         string
	ClientID      string
	PrivateKeyPEM string
}

func (c AppleCredentials) Complete() bool {
	return strings.TrimSpace(c.TeamID) != "" &&
		strings.TrimSpace(c.KeyID) != "" &&
		strings.TrimSpace(c.ClientID) != "" &&
		strings.TrimSpace(c.PrivateKeyPEM) != ""
}

type AppleRESTClient struct {
	creds     AppleCredentials
	key       *ecdsa.PrivateKey
	tokenURL  string
	revokeURL string
	client    *http.Client
}

func NewAppleRESTClient(creds AppleCredentials) (*AppleRESTClient, error) {
	return NewAppleRESTClientWithURLs(creds, appleTokenURL, appleRevokeURL, nil)
}

func NewAppleRESTClientWithURLs(creds AppleCredentials, tokenURL, revokeURL string, client *http.Client) (*AppleRESTClient, error) {
	if !creds.Complete() {
		return nil, errors.New("apple credentials are incomplete")
	}
	pemText := strings.ReplaceAll(creds.PrivateKeyPEM, `\n`, "\n")
	key, err := jwt.ParseECPrivateKeyFromPEM([]byte(pemText))
	if err != nil {
		return nil, fmt.Errorf("parse apple private key: %w", err)
	}
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second}
	}
	return &AppleRESTClient{
		creds:     creds,
		key:       key,
		tokenURL:  tokenURL,
		revokeURL: revokeURL,
		client:    client,
	}, nil
}

func (c *AppleRESTClient) clientSecret() (string, error) {
	now := time.Now()
	token := jwt.NewWithClaims(jwt.SigningMethodES256, jwt.RegisteredClaims{
		Issuer:    c.creds.TeamID,
		Subject:   c.creds.ClientID,
		Audience:  jwt.ClaimStrings{appleAudience},
		IssuedAt:  jwt.NewNumericDate(now),
		ExpiresAt: jwt.NewNumericDate(now.Add(5 * time.Minute)),
	})
	token.Header["kid"] = c.creds.KeyID
	return token.SignedString(c.key)
}

func (c *AppleRESTClient) postForm(ctx context.Context, endpoint string, form url.Values) ([]byte, error) {
	secret, err := c.clientSecret()
	if err != nil {
		return nil, err
	}
	form.Set("client_id", c.creds.ClientID)
	form.Set("client_secret", secret)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, strings.NewReader(form.Encode()))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	resp, err := c.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<16))
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("apple %s returned %d: %s", endpoint, resp.StatusCode, strings.TrimSpace(string(body)))
	}
	return body, nil
}

func (c *AppleRESTClient) ExchangeCode(ctx context.Context, authorizationCode string) (string, error) {
	body, err := c.postForm(ctx, c.tokenURL, url.Values{
		"grant_type": {"authorization_code"},
		"code":       {authorizationCode},
	})
	if err != nil {
		return "", err
	}
	var payload struct {
		RefreshToken string `json:"refresh_token"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		return "", err
	}
	if payload.RefreshToken == "" {
		return "", errors.New("apple token response missing refresh_token")
	}
	return payload.RefreshToken, nil
}

func (c *AppleRESTClient) RevokeRefreshToken(ctx context.Context, refreshToken string) error {
	_, err := c.postForm(ctx, c.revokeURL, url.Values{
		"token":           {refreshToken},
		"token_type_hint": {"refresh_token"},
	})
	return err
}
