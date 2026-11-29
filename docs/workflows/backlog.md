# Project Backlog & Delivery Slices

All delivery slices have been implemented, tested, and verified for the release of Kambi Care.

---

## Completed Delivery Slices

### Slice 1: Monorepo Foundation & Health Route (Done)
- Set up root npm workspace with `apps/api` and `apps/web`.
- Initial `GET /health` endpoint with Vitest coverage.
- Monorepo package manifests and shared TypeScript configurations.

### Slice 2: Domain Modeling & Hexagonal Architecture (Done)
- Pure domain models: Patients, Camps, Screenings, Referrals, Slots, Users, and Audit Logs.
- Repository ports, Auth ports, and Notification ports.
- Domain error hierarchy (`DomainError`, `NotFoundError`, `UnauthorizedError`, `ForbiddenError`, `NotCurrentOwnerError`, `ConflictError`, `ValidationError`).

### Slice 3: In-Memory & PostgreSQL Dual Storage (Done)
- Full in-memory implementations for rapid local testing and demo execution.
- PostgreSQL schema DDL migration script (`001_initial_schema.sql`).
- Migration runner with automated idempotent table creation.
- Connection pooling and SQL query adapters.
- Unified Repository Contract Test Suite (`test/repositories/contract/repositoryContractTests.ts`) passing on both storage adapters.

### Slice 4: Authentication & Role-Based Authorization (Done)
- Replaced development stub `x-actor-id` with HMAC-SHA256 JWT tokens.
- Secure password hashing using cryptographic scrypt.
- Role checks for 5 staff roles (`OUTREACH_LEAD`, `CLINICIAN`, `FRONT_DESK`, `FOLLOW_UP_OFFICER`, `SUPERVISOR`).
- 403 `NOT_CURRENT_OWNER` protection preventing unassigned modifications.
- Permanent audit log tracking authenticated actor ID, role, and timestamp.
- Full role authorization tests (`test/rolesAndSecurity.test.ts`).

### Slice 5: Track 2 Outreach Follow-up Workflow (Done)
- `GET /queue/today` with urgency triage and enriched referral/patient items.
- `POST /referrals/:id/contact-attempts` with status updates, notes, and notification stubs.
- `GET /slots` and `POST /referrals/:id/booking` with concurrency protection.
- Privacy-preserving logger sanitizing patient names and medical measurements (`test/privacyLogger.test.ts`).
- Server restart persistence verification (`test/restartPersistence.test.ts`).

### Slice 6: Containerization & Deployment Configuration (Done)
- Multi-stage Dockerfile for `apps/api` with non-root security.
- `docker-compose.yml` for local multi-container development.
- Architectural, deployment, security, and ADR documentation.

### Slice 7: Frontend Web Application & Follow-Up Queue (Done)
- Single-page application in `apps/web` with React, TypeScript, and Vite.
- Responsive Follow-Up Queue with 50-item pagination, status badges, and search filtering.
- Referral Detail view with contact attempt history timeline.
- Debounced patient search and validated registration form with KDPA consent.
- Direct slot picker for clinician appointment bookings.

### Slice 8: Workload Balancing & Least-Loaded Auto-Assignment (Done)
- Auto-assignment engine routing new camp referrals to least-loaded active outreach officers.
- Uncalled referral summary endpoint (`GET /referrals/uncalled-count`).
- Automated tests verifying load distribution and ownership tracking.

### Slice 9: Privacy-Preserving Claude Assistant & Twilio Notifications (Done)
- Claude 3.5 Sonnet integration for bilingual SMS reminders (English & Kiswahili).
- Zero PII exposure boundary for external AI endpoints.
- Twilio notification adapter behind `INotificationService` with delivery status tracking.
- Operational dashboard with aggregate metric tiles, plain-CSS charts, and overdue tracking.
- Complete test suite: 35 test files, 222 tests passing across API and Web.
