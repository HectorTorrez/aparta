package httpx

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
)

const (
	DefaultMaxBodyBytes int64 = 1 << 20
	StoreMaxBodyBytes   int64 = 2 << 20
)

var ErrTrailingData = errors.New("unexpected trailing data in JSON body")

func DecodeJSON(w http.ResponseWriter, r *http.Request, maxBytes int64, target any) error {
	if r.Body == nil {
		return io.EOF
	}
	defer r.Body.Close()

	reader := http.MaxBytesReader(w, r.Body, maxBytes)
	dec := json.NewDecoder(reader)
	if err := dec.Decode(target); err != nil {
		return err
	}
	if err := dec.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		return ErrTrailingData
	}
	return nil
}

func DecodeOptionalJSON(w http.ResponseWriter, r *http.Request, maxBytes int64, target any) error {
	if r.Body == nil {
		return nil
	}
	err := DecodeJSON(w, r, maxBytes, target)
	if errors.Is(err, io.EOF) {
		return nil
	}
	return err
}

func WriteJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func WriteError(w http.ResponseWriter, status int, message string) {
	WriteJSON(w, status, map[string]string{"error": message})
}
