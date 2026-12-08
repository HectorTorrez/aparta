package auth

import (
	"context"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"math/big"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

func TestAppleVerifierWithMockJWKS(t *testing.T) {
	priv, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatalf("generate rsa key: %v", err)
	}

	eBytes := big.NewInt(int64(priv.PublicKey.E)).Bytes()
	jwksServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = json.NewEncoder(w).Encode(appleJWKS{
			Keys: []appleJWK{
				{
					Kid: "kid-1",
					N:   base64.RawURLEncoding.EncodeToString(priv.PublicKey.N.Bytes()),
					E:   base64.RawURLEncoding.EncodeToString(eBytes),
				},
			},
		})
	}))
	defer jwksServer.Close()

	signToken := func(aud string) string {
		tok := jwt.NewWithClaims(jwt.SigningMethodRS256, AppleClaims{
			Email: "valeria@icloud.com",
			RegisteredClaims: jwt.RegisteredClaims{
				Issuer:    "https://appleid.apple.com",
				Subject:   "apple-sub-123",
				Audience:  jwt.ClaimStrings{aud},
				ExpiresAt: jwt.NewNumericDate(time.Now().Add(5 * time.Minute)),
			},
		})
		tok.Header["kid"] = "kid-1"
		signed, err := tok.SignedString(priv)
		if err != nil {
			t.Fatalf("sign apple token: %v", err)
		}
		return signed
	}

	verifier := NewAppleVerifierWithURL([]string{"com.aparta.app"}, jwksServer.URL, jwksServer.Client())

	claims, err := verifier.Verify(context.Background(), signToken("com.aparta.app"))
	if err != nil {
		t.Fatalf("expected valid apple token, got %v", err)
	}
	if claims.Email != "valeria@icloud.com" || claims.Subject != "apple-sub-123" {
		t.Fatalf("unexpected apple claims: %+v", claims)
	}

	if _, err := verifier.Verify(context.Background(), signToken("com.other.app")); err == nil {
		t.Fatal("expected audience mismatch error")
	}

	rawNonce := "apple-test-nonce-123"
	sum := sha256.Sum256([]byte(rawNonce))
	hashedNonce := hex.EncodeToString(sum[:])

	tokWithNonce := jwt.NewWithClaims(jwt.SigningMethodRS256, AppleClaims{
		Email: "valeria@icloud.com",
		Nonce: hashedNonce,
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    "https://appleid.apple.com",
			Subject:   "apple-sub-123",
			Audience:  jwt.ClaimStrings{"com.aparta.app"},
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(5 * time.Minute)),
		},
	})
	tokWithNonce.Header["kid"] = "kid-1"
	signedNonceTok, err := tokWithNonce.SignedString(priv)
	if err != nil {
		t.Fatalf("sign apple nonce token: %v", err)
	}

	nonceClaims, err := verifier.Verify(context.Background(), signedNonceTok)
	if err != nil {
		t.Fatalf("expected valid nonce token, got %v", err)
	}
	if nonceClaims.Nonce != hashedNonce {
		t.Fatalf("expected nonce %q, got %q", hashedNonce, nonceClaims.Nonce)
	}
}
