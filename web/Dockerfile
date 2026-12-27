FROM node:24-alpine AS build
WORKDIR /repo/web
RUN corepack enable
COPY web/package.json web/pnpm-lock.yaml web/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY web/ ./
COPY src/domain/ ../src/domain/
COPY src/utils/ ../src/utils/
COPY src/queries/invalidation.ts src/queries/keys.ts src/queries/queryState.ts src/queries/storeLoader.ts ../src/queries/
RUN pnpm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=build /repo/web/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
