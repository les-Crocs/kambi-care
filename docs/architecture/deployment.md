# Deployment and Operations Guide

## Overview
This document covers containerization, local development, environment configuration, and hosted pilot deployment for the KambiCare API.

---

## 1. Local Development with Docker Compose

To start the API and PostgreSQL together on a clean machine:

```bash
docker compose up --build
```

Services started:
- **`postgres`**: PostgreSQL 16 container running on `localhost:5432` with healthchecks and persistent volume `postgres_data`.
- **`api`**: Multi-stage Node.js 20 production image listening on `http://localhost:3000`.

### Verifying Service Health
```bash
curl http://localhost:3000/health
# Response: {"status":"ok"}
```

---

## 2. Docker Container Details
The API image (`apps/api/Dockerfile`) uses a multi-stage build:
- **Builder stage**: Installs development dependencies and builds TypeScript into `dist/`.
- **Runner stage**:
  - Uses `node:20-alpine` base image.
  - Runs under the non-root `node` user for least-privilege security.
  - Installs only production dependencies (`npm ci --omit=dev`).
  - Contains no dev dependencies, source code, or secrets.

---

## 3. Environment Variables

| Variable | Default (Dev) | Description |
|---|---|---|
| `PORT` | `3000` | HTTP listening port |
| `STORAGE_DRIVER` | `in-memory` | `postgres` or `in-memory` |
| `DATABASE_URL` | `postgresql://...` | Connection URI for PostgreSQL database |
| `JWT_SECRET` | Dev string | Minimum 32-character HMAC secret for JWT signing |

---

## 4. Database Migrations
PostgreSQL migrations run automatically upon startup when `STORAGE_DRIVER=postgres` is set.
Migration files are located in:
`apps/api/src/infrastructure/persistence/postgres/migrations/`

To run database migrations manually or in CI:
```typescript
import { DbConnection } from "./infrastructure/persistence/postgres/dbConnection.js";
import { MigrationRunner } from "./infrastructure/persistence/postgres/migrationRunner.js";

const pool = DbConnection.getPool(process.env.DATABASE_URL);
const runner = new MigrationRunner(pool);
await runner.runMigrations();
```

---

## 5. Backups and Disaster Recovery
### Creating a Backup
```bash
docker exec -t kambi-care-db pg_dump -U kambicare -d kambi_care -F c -b -v -f /tmp/kambi_care_backup.dump
docker cp kambi-care-db:/tmp/kambi_care_backup.dump ./backups/
```

### Restoring from Backup
```bash
docker cp ./backups/kambi_care_backup.dump kambi-care-db:/tmp/kambi_care_backup.dump
docker exec -t kambi-care-db pg_restore -U kambicare -d kambi_care -v /tmp/kambi_care_backup.dump --clean
```
