# Stage 1: Build TypeScript source
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root workspace manifest and locks
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/

# Install all dependencies including devDependencies for build
RUN npm ci

# Copy API source and tsconfig
COPY apps/api/tsconfig.json ./apps/api/
COPY apps/api/src/ ./apps/api/src/

# Compile TypeScript to JavaScript in apps/api/dist
RUN npm run build --workspace apps/api

# Stage 2: Minimal Production Image
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Give the unprivileged node user ownership of the app folder before switching users
RUN chown node:node /app

# Security: Run as unprivileged node user
USER node

# Copy production package manifests
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node apps/api/package.json ./apps/api/

# Install only production dependencies
RUN npm ci --omit=dev

# Copy compiled files and migrations from builder
COPY --chown=node:node --from=builder /app/apps/api/dist ./apps/api/dist
COPY --chown=node:node apps/api/src/infrastructure/persistence/postgres/migrations ./apps/api/dist/infrastructure/persistence/postgres/migrations

WORKDIR /app/apps/api

EXPOSE 3000

CMD ["node", "dist/server.js"]
