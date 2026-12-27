FROM golang:alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /aparta-api ./cmd/api

FROM alpine:3.21
RUN apk add --no-cache ca-certificates \
  && adduser -D -H -u 10001 aparta \
  && mkdir -p /data/uploads \
  && chown -R aparta:aparta /data
COPY --from=builder /aparta-api /aparta-api
ENV ENV=production
USER aparta
EXPOSE 8080
ENTRYPOINT ["/aparta-api"]
