package httpx

import (
	"compress/gzip"
	"net/http"
	"strings"
	"sync"
)

const minCompressBytes = 1024

var gzipPool = sync.Pool{New: func() any {
	writer, _ := gzip.NewWriterLevel(nil, gzip.BestSpeed)
	return writer
}}

type compressWriter struct {
	http.ResponseWriter
	gz      *gzip.Writer
	status  int
	started bool
}

func (c *compressWriter) WriteHeader(status int) {
	if c.status == 0 {
		c.status = status
	}
}

func (c *compressWriter) Write(data []byte) (int, error) {
	if !c.started {
		c.start(len(data))
	}
	if c.gz != nil {
		return c.gz.Write(data)
	}
	return c.ResponseWriter.Write(data)
}

func (c *compressWriter) start(firstWrite int) {
	c.started = true
	if c.status == 0 {
		c.status = http.StatusOK
	}
	if c.shouldCompress(firstWrite) {
		header := c.Header()
		header.Set("Content-Encoding", "gzip")
		header.Del("Content-Length")
		c.gz = gzipPool.Get().(*gzip.Writer)
		c.gz.Reset(c.ResponseWriter)
	}
	c.ResponseWriter.WriteHeader(c.status)
}

func (c *compressWriter) shouldCompress(firstWrite int) bool {
	header := c.Header()
	if header.Get("Content-Encoding") != "" || c.status != http.StatusOK && c.status != http.StatusCreated {
		return false
	}
	contentType := header.Get("Content-Type")
	return strings.HasPrefix(contentType, "text/html") ||
		strings.HasPrefix(contentType, "application/json") && firstWrite >= minCompressBytes
}

func (c *compressWriter) finish() {
	if !c.started && c.status != 0 {
		c.started = true
		c.ResponseWriter.WriteHeader(c.status)
	}
	if c.gz != nil {
		_ = c.gz.Close()
		gzipPool.Put(c.gz)
		c.gz = nil
	}
}

func Compress() func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if strings.HasPrefix(r.URL.Path, "/uploads/") {
				next.ServeHTTP(w, r)
				return
			}
			w.Header().Add("Vary", "Accept-Encoding")
			if r.Method == http.MethodHead || !strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
				next.ServeHTTP(w, r)
				return
			}
			writer := &compressWriter{ResponseWriter: w}
			next.ServeHTTP(writer, r)
			writer.finish()
		})
	}
}
