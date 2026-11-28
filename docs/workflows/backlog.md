# Project Backlog and Tracking Slices

## Work Slices

### Slice 1: Monorepo Foundation & Health Route (Done)
- Set up root npm workspace with `apps/api`.
- Initial `GET /health` endpoint and Vitest test.
- Monorepo package manifests and initial TypeScript configurations.

### Slice 2: Domain Modeling & Ports Architecture (Done)
- Pure domain models for Patients, Camps, Screenings, Referrals, Slots, Users, and Audit Logs.
- Repository ports, Auth ports, and Notification ports.
- Domain error hierarchy (`DomainError`, `NotFoundError`, `UnauthorizedError`, `ForbiddenError`, `NotCurrentOwnerError`, `ConflictError`, `ValidationError`).

### Slice 3: In-Memory & PostgreSQL Dual Storage (Done - Resolves Issue #2 Part A)
- Full In-Memory implementations for all repository ports.
- PostgreSQL schema DDL migration script (`001_initial_schema.sql`).
- Migration runner with automated idempotent table creation.
- PostgreSQL repository adapters with connection pooling and SQL queries.
- Unified Repository Contract Test Suite (`test/repositories/contract/repositoryContractTests.ts`) passing on both storage adapters.

### Slice 4: Authentication & Role-Based Authorization (Done - Resolves Issue #2 Part B & A-22)
- Replaced development stub `x-actor-id` with HMAC-SHA256 JWT tokens.
- Secure password hashing using cryptographic scrypt.
- Role checks for 5 staff roles (`CAMP_COORDINATOR`, `CLINICIAN`, `FRONT_DESK`, `FOLLOW_UP_OFFICER`, `SUPERVISOR`).
- 403 `NOT_CURRENT_OWNER` enforcement for follow-up officers.
- Permanent audit log tracking authenticated actor ID and role.
- Comprehensive role authorization tests (`test/rolesAndSecurity.test.ts`).

### Slice 5: Track 2 Outreach Follow-up Workflow (Done)
- `GET /queue/today` with count and enriched referral/patient items.
- `POST /referrals/:id/contact-attempts` with status updates and notification stubs.
- `GET /slots` and `POST /referrals/:id/booking` with concurrency protection.
- Privacy-preserving logger sanitizing patient names and medical measurements (`test/privacyLogger.test.ts`).
- Server restart persistence verification (`test/restartPersistence.test.ts`).

### Slice 6: Containerization & Deployment Configuration (Done - Resolves Issue #3)
- Multi-stage Dockerfile for `apps/api` with non-root security.
- `docker-compose.yml` for local multi-container development.
- Architectural, deployment, security, and ADR documentation.
