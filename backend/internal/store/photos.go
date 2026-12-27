package store

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"aparta/backend/internal/httpx"
	"golang.org/x/image/draw"
	_ "golang.org/x/image/webp"
)

const (
	maxPhotoUploadBytes = 5 << 20
	maxPhotoSide        = 8000
	maxPhotoPixels      = 25_000_000
	maxPhotosPerUser    = 5000
	thumbnailQuality    = 80
	thumbnailWorkers    = 2
)

var (
	thumbnailWidths    = []int{160, 320, 640}
	thumbnailSlots     = make(chan struct{}, thumbnailWorkers)
	safeUploadFilename = regexp.MustCompile(`^[a-f0-9]{32}\.(jpg|png|webp)$`)
	uploadedPhotoURL   = regexp.MustCompile(`/uploads/[a-f0-9]{32}\.(jpg|png|webp)$`)
	allowedPhotoTypes  = map[string]string{
		"image/jpeg": ".jpg",
		"image/png":  ".png",
		"image/webp": ".webp",
	}
)

func thumbnailURL(uri string, width int) string {
	if !uploadedPhotoURL.MatchString(uri) {
		return uri
	}
	return uri + "?w=" + strconv.Itoa(width)
}

func (h *Handler) UploadPhoto(w http.ResponseWriter, r *http.Request) {
	principal, ok := httpx.PrincipalFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "No autorizado.")
		return
	}
	if h.uploadDir == "" {
		httpx.WriteError(w, http.StatusServiceUnavailable, "El almacenamiento de fotos no está configurado.")
		return
	}
	if !h.uploadLimit.Allow(principal.UserID, time.Now()) {
		w.Header().Set("Retry-After", "60")
		httpx.WriteError(w, http.StatusTooManyRequests, "Subiste muchas fotos seguidas. Espera un momento e intenta de nuevo.")
		return
	}

	data, message := readPhoto(w, r)
	if message != "" {
		httpx.WriteError(w, http.StatusBadRequest, message)
		return
	}
	ext, allowed := allowedPhotoTypes[http.DetectContentType(data)]
	if !allowed || !decodableSize(data) {
		httpx.WriteError(w, http.StatusBadRequest, "Formato de imagen no permitido. Usa JPG, PNG o WebP.")
		return
	}

	filename, err := h.savePhoto(r.Context(), principal.UserID, data, ext)
	switch {
	case errors.Is(err, ErrPhotoQuota):
		httpx.WriteError(w, http.StatusConflict, "Llegaste al máximo de fotos de tu cuenta.")
	case errors.Is(err, ErrUserNotFound):
		httpx.WriteError(w, http.StatusUnauthorized, "Usuario no encontrado.")
	case err != nil:
		h.logger.Error("save photo failed", "error", err, "user_id", principal.UserID)
		httpx.WriteError(w, http.StatusInternalServerError, "No pudimos guardar la foto.")
	default:
		httpx.WriteJSON(w, http.StatusCreated, map[string]string{
			"url": fmt.Sprintf("%s/uploads/%s", h.resolveBaseURL(r), filename),
		})
	}
}

func readPhoto(w http.ResponseWriter, r *http.Request) ([]byte, string) {
	r.Body = http.MaxBytesReader(w, r.Body, maxPhotoUploadBytes+1024)
	source := io.Reader(r.Body)
	if strings.HasPrefix(r.Header.Get("Content-Type"), "multipart/form-data") {
		if err := r.ParseMultipartForm(maxPhotoUploadBytes); err != nil {
			return nil, "La foto supera el límite permitido de 5 MB."
		}
		file, _, err := r.FormFile("file")
		if err != nil {
			return nil, "Falta el archivo de imagen."
		}
		defer file.Close()
		source = file
	}
	data, err := io.ReadAll(io.LimitReader(source, maxPhotoUploadBytes+1))
	if err != nil {
		return nil, "No pudimos leer la imagen enviada."
	}
	if len(data) == 0 || len(data) > maxPhotoUploadBytes {
		return nil, "La foto debe pesar entre 1 byte y 5 MB."
	}
	return data, ""
}

func decodableSize(data []byte) bool {
	size, _, err := image.DecodeConfig(bytes.NewReader(data))
	return err == nil &&
		size.Width > 0 && size.Height > 0 &&
		size.Width <= maxPhotoSide && size.Height <= maxPhotoSide &&
		size.Width*size.Height <= maxPhotoPixels
}

func (h *Handler) savePhoto(ctx context.Context, userID string, data []byte, ext string) (string, error) {
	if err := os.MkdirAll(h.uploadDir, 0o750); err != nil {
		return "", err
	}
	name := make([]byte, 16)
	if _, err := rand.Read(name); err != nil {
		return "", err
	}
	filename := hex.EncodeToString(name) + ext
	if err := h.service.RegisterPhoto(ctx, userID, filename); err != nil {
		return "", err
	}
	return filename, writeFileAtomically(filepath.Join(h.uploadDir, filename), data)
}

func writeFileAtomically(path string, data []byte) error {
	temporary, err := os.CreateTemp(filepath.Dir(path), ".partial-*")
	if err != nil {
		return err
	}
	defer os.Remove(temporary.Name())
	if _, err := temporary.Write(data); err != nil {
		temporary.Close()
		return err
	}
	if err := temporary.Close(); err != nil {
		return err
	}
	return os.Rename(temporary.Name(), path)
}

func (h *Handler) ServeUploadedPhoto(w http.ResponseWriter, r *http.Request) {
	filename := r.PathValue("filename")
	if h.uploadDir == "" || !safeUploadFilename.MatchString(filename) {
		http.NotFound(w, r)
		return
	}
	path := filepath.Join(h.uploadDir, filename)
	if width, err := strconv.Atoi(r.URL.Query().Get("w")); err == nil && slices.Contains(thumbnailWidths, width) {
		thumbnail, err := h.thumbnail(r.Context(), filename, width)
		if err == nil {
			path = thumbnail
		} else if !errors.Is(err, os.ErrNotExist) && r.Context().Err() == nil {
			h.logger.Warn("thumbnail failed", "error", err, "filename", filename)
		}
	}
	h.servePhotoFile(w, r, path)
}

func (h *Handler) servePhotoFile(w http.ResponseWriter, r *http.Request, path string) {
	file, err := os.Open(path)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	w.Header().Set("Cross-Origin-Resource-Policy", "cross-origin")
	http.ServeContent(w, r, filepath.Base(path), info.ModTime(), file)
}

func thumbnailPath(dir, filename string, width int) string {
	ext := ".jpg"
	if filepath.Ext(filename) == ".png" {
		ext = ".png"
	}
	base := strings.TrimSuffix(filename, filepath.Ext(filename))
	return filepath.Join(dir, fmt.Sprintf("%s-w%d%s", base, width, ext))
}

func (h *Handler) thumbnail(ctx context.Context, filename string, width int) (string, error) {
	target := thumbnailPath(h.uploadDir, filename, width)
	if _, err := os.Stat(target); err == nil {
		return target, nil
	}
	select {
	case thumbnailSlots <- struct{}{}:
		defer func() { <-thumbnailSlots }()
	case <-ctx.Done():
		return "", ctx.Err()
	}
	if _, err := os.Stat(target); err == nil {
		return target, nil
	}

	original := filepath.Join(h.uploadDir, filename)
	data, err := os.ReadFile(original)
	if err != nil {
		return "", err
	}
	if !decodableSize(data) {
		return original, nil
	}
	decoded, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return "", err
	}
	bounds := decoded.Bounds()
	if bounds.Dx() <= width || filepath.Ext(filename) == ".webp" && !isOpaque(decoded) {
		return original, nil
	}
	height := max(1, bounds.Dy()*width/bounds.Dx())
	resized := image.NewRGBA(image.Rect(0, 0, width, height))
	draw.BiLinear.Scale(resized, resized.Bounds(), decoded, bounds, draw.Src, nil)

	var encoded bytes.Buffer
	if filepath.Ext(target) == ".png" {
		err = png.Encode(&encoded, resized)
	} else {
		err = jpeg.Encode(&encoded, resized, &jpeg.Options{Quality: thumbnailQuality})
	}
	if err != nil {
		return "", err
	}
	return target, writeFileAtomically(target, encoded.Bytes())
}

func isOpaque(decoded image.Image) bool {
	checked, ok := decoded.(interface{ Opaque() bool })
	return !ok || checked.Opaque()
}

func (h *Handler) PrepareAccountDeletion(ctx context.Context, userID string) (func(), error) {
	filenames, err := h.service.ListPhotos(ctx, userID)
	if err != nil {
		return nil, err
	}
	return func() {
		for _, filename := range filenames {
			h.removePhoto(filename)
		}
	}, nil
}

func (h *Handler) removePhoto(filename string) {
	if h.uploadDir == "" || !safeUploadFilename.MatchString(filename) {
		return
	}
	paths := []string{filepath.Join(h.uploadDir, filename)}
	for _, width := range thumbnailWidths {
		paths = append(paths, thumbnailPath(h.uploadDir, filename, width))
	}
	for _, path := range paths {
		if err := os.Remove(path); err != nil && !errors.Is(err, os.ErrNotExist) {
			h.logger.Error("remove photo failed", "error", err, "filename", filename)
		}
	}
}
