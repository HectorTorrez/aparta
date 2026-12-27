package auth

import (
	"context"
	"crypto/rsa"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"slices"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const appleJWKSURL = "https://appleid.apple.com/auth/keys"

type AppleTokenVerifier interface {
	Verify(ctx context.Context, identityToken string) (*AppleClaims, error)
}

type appleJWK struct {
	Kid string `json:"kid"`
	N   string `json:"n"`
	E   string `json:"e"`
}

type appleJWKS struct {
	Keys []appleJWK `json:"keys"`
}

type AppleClaims struct {
	Email         string `json:"email"`
	EmailVerified any    `json:"email_verified,omitempty"`
	Nonce         string `json:"nonce,omitempty"`
	jwt.RegisteredClaims
}

func (c AppleClaims) emailRejected() bool {
	return c.EmailVerified == false || c.EmailVerified == "false"
}

type AppleVerifier struct {
	clientIDs []string
	jwksURL   string
	client    *http.Client
	mu        sync.RWMutex
	keys      map[string]*rsa.PublicKey
	fetchedAt time.Time
}

func NewAppleVerifier(clientIDs []string) *AppleVerifier {
	return NewAppleVerifierWithURL(clientIDs, appleJWKSURL, &http.Client{Timeout: 8 * time.Second})
}

func NewAppleVerifierWithURL(clientIDs []string, jwksURL string, client *http.Client) *AppleVerifier {
	if client == nil {
		client = &http.Client{Timeout: 8 * time.Second}
	}
	return &AppleVerifier{
		clientIDs: clientIDs,
		jwksURL:   jwksURL,
		client:    client,
		keys:      map[string]*rsa.PublicKey{},
	}
}

func (v *AppleVerifier) Verify(ctx context.Context, identityToken string) (*AppleClaims, error) {
	parsed, err := jwt.ParseWithClaims(identityToken, &AppleClaims{}, func(token *jwt.Token) (any, error) {
		if _, ok := token.Method.(*jwt.SigningMethodRSA); !ok {
			return nil, errors.New("unexpected apple signing method")
		}
		kid, _ := token.Header["kid"].(string)
		if kid == "" {
			return nil, errors.New("missing kid")
		}
		return v.publicKey(ctx, kid)
	}, jwt.WithIssuer("https://appleid.apple.com"), jwt.WithValidMethods([]string{jwt.SigningMethodRS256.Alg()}), jwt.WithExpirationRequired())
	if err != nil {
		return nil, err
	}
	claims, ok := parsed.Claims.(*AppleClaims)
	if !ok || !parsed.Valid || claims.Subject == "" {
		return nil, errors.New("invalid apple token")
	}
	if len(v.clientIDs) > 0 {
		matched := false
		for _, aud := range claims.Audience {
			if slices.Contains(v.clientIDs, aud) {
				matched = true
				break
			}
		}
		if !matched {
			return nil, errors.New("apple token audience mismatch")
		}
	}
	return claims, nil
}

func (v *AppleVerifier) publicKey(ctx context.Context, kid string) (*rsa.PublicKey, error) {
	v.mu.RLock()
	if key, ok := v.keys[kid]; ok && time.Since(v.fetchedAt) < time.Hour {
		v.mu.RUnlock()
		return key, nil
	}
	v.mu.RUnlock()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, v.jwksURL, nil)
	if err != nil {
		return nil, err
	}
	resp, err := v.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("apple jwks unexpected status: %d", resp.StatusCode)
	}

	var jwks appleJWKS
	if err := json.NewDecoder(resp.Body).Decode(&jwks); err != nil {
		return nil, err
	}
	next := make(map[string]*rsa.PublicKey, len(jwks.Keys))
	for _, item := range jwks.Keys {
		pub, err := parseRSAPublicKey(item.N, item.E)
		if err == nil && item.Kid != "" {
			next[item.Kid] = pub
		}
	}

	v.mu.Lock()
	v.keys = next
	v.fetchedAt = time.Now()
	key, ok := v.keys[kid]
	v.mu.Unlock()

	if !ok {
		return nil, errors.New("apple public key not found")
	}
	return key, nil
}

func parseRSAPublicKey(nStr, eStr string) (*rsa.PublicKey, error) {
	nBytes, err := base64.RawURLEncoding.DecodeString(nStr)
	if err != nil || len(nBytes) == 0 {
		return nil, errors.New("invalid rsa modulus")
	}
	eBytes, err := base64.RawURLEncoding.DecodeString(eStr)
	if err != nil || len(eBytes) == 0 {
		return nil, errors.New("invalid rsa exponent")
	}
	e := 0
	for _, b := range eBytes {
		e = e<<8 + int(b)
	}
	if e <= 0 {
		return nil, errors.New("invalid rsa exponent")
	}
	return &rsa.PublicKey{
		N: new(big.Int).SetBytes(nBytes),
		E: e,
	}, nil
}
