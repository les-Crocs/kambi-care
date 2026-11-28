# ADR 0002: In-Memory Persistence First with Dual PostgreSQL Adapters

## Status
Accepted (Implements Issue #2 Part A)

## Context
During initial development, rapid prototyping, and CI test execution, relying strictly on a live PostgreSQL database can slow down feedback loops and introduce environment friction. However, real pilot deployments require durable, ACID-compliant relational storage across server restarts.

## Decision
1. We define explicit repository interfaces (Ports) in `src/application/ports/` for all entities (`IPatientRepository`, `ICampRepository`, `IScreeningRepository`, `IReferralRepository`, `IAppointmentSlotRepository`, `IUserRepository`, `IAuditLogRepository`).
2. We provide two interchangeable adapter sets:
   - **In-Memory**: Used for rapid development, testing, and isolated unit tests with zero infrastructure overhead.
   - **PostgreSQL**: Implements identical interfaces with SQL queries, transactions, connection pooling, and DDL migrations.
3. We implement a **Repository Contract Test Suite** (`test/repositories/contract/repositoryContractTests.ts`) that runs identical test scenarios against both adapters, guaranteeing behavioural parity.
4. Storage selection is configurable via the `STORAGE_DRIVER` environment variable (`postgres` or `in-memory`).

## Consequences
- No database drift: changes to queries or schema must pass the contract suite.
- Tests run fast in local environments and CI pipelines.
- Production and hosted pilot setups persist all data durably across server restarts using PostgreSQL.
