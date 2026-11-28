# ADR 0001: Hexagonal Architecture (Ports and Adapters) & Domain-Driven Design

## Status
Accepted

## Context
KambiCare coordinates post-camp patient follow-ups and clinic referrals for community health camps. To prevent vendor lock-in, ensure rigorous testability without requiring external infrastructure for every unit test, and maintain separation between clinical domain logic and HTTP/database frameworks, we need an architectural pattern that isolates the core domain.

## Decision
We adopt Hexagonal Architecture (Ports and Adapters) paired with Domain-Driven Design (DDD):
1. **Domain Layer (`apps/api/src/domain/`)**: Pure TypeScript entities, value objects, domain logic, and errors. Zero dependencies on Express, databases, ORMs, or network libraries.
2. **Application Layer (`apps/api/src/application/`)**: Ports (interfaces) for repositories, token generation, and notifications, alongside Application Services orchestrating use cases.
3. **Infrastructure Layer (`apps/api/src/infrastructure/`)**: Adapters implementing the ports (In-Memory repositories, PostgreSQL repositories, JWT token service, Privacy logger, SMS/call stubs).
4. **Interface Layer (`apps/api/src/interfaces/http/`)**: HTTP controllers, Express routers, authentication, and role authorization middlewares.

## Consequences
- The domain model is decoupled from database engines and HTTP transport.
- The repository contract test suite can run identically against in-memory mocks and PostgreSQL adapters.
- Business rules (such as referral status transitions and ownership verification) are centralized in domain models and application services.
