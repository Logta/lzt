# Go demo用Dockerfile（マルチステージビルド）
# 版の更新は Dependabot が PR にする

# ビルドステージ
FROM golang:1.27-alpine AS builder

WORKDIR /app

# Go modulesのダウンロード
COPY demo-go/go.* ./
RUN go mod download || true

# ソースコードのコピー
COPY demo-go/ .

# バイナリのビルド
RUN CGO_ENABLED=0 GOOS=linux go build -o server .

# 実行ステージ
FROM alpine:3.25

RUN apk --no-cache add ca-certificates

WORKDIR /app

# ビルドステージからバイナリをコピー
COPY --from=builder /app/server .

# テンプレートをコピー（バンドルは含めない。docker-compose.ymlでdemo-go/staticをマウントする）
COPY demo-go/templates ./templates

# ポートの公開。既定ではコンテナの外から開けないので、すべての接続を受ける
ENV ADDR=0.0.0.0:8080
EXPOSE 8080

USER nobody

# サーバーの実行
CMD ["./server"]
