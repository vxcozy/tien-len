FROM node:22-slim

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

# Copy workspace config
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./

# Copy package.json files for all packages
COPY packages/shared/package.json ./packages/shared/
COPY packages/engine/package.json ./packages/engine/
COPY apps/server/package.json ./apps/server/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages/shared/src/ ./packages/shared/src/
COPY packages/engine/src/ ./packages/engine/src/
COPY apps/server/tsconfig.json ./apps/server/
COPY apps/server/src/ ./apps/server/src/

# Build
RUN pnpm --filter @tienlen/server build

EXPOSE 3001

ENV NODE_ENV=production
ENV PORT=3001

CMD ["node", "apps/server/dist/index.js"]
