# Node.js開発環境用Dockerfile
# mise.tomlで指定されたバージョンに合わせる
FROM node:26.15.1-slim

# pnpmのインストール（mise.tomlで指定されたバージョン）
RUN npm install -g pnpm@12.31.0

# 作業ディレクトリの設定
WORKDIR /app
RUN chown node:node /app

# 依存のコードを管理者権限で動かさない
USER node

# package.jsonとpnpm-lock.yamlをコピー
COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=node:node packages/lit-components/package.json ./packages/lit-components/
COPY --chown=node:node packages/react-demo/package.json ./packages/react-demo/

# 依存関係のインストール
RUN pnpm install --frozen-lockfile

# ソースコードをコピー
COPY --chown=node:node . .

# ポートの公開
EXPOSE 5173 6006

# デフォルトコマンド
CMD ["pnpm", "dev"]
