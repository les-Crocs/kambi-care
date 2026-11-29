# Architecture

KambiCare is a community health outreach platform. It answers one question for staff: **who needs action today, who owns it, and what happened last?**

The full design lives in `docs/architecture/`. This page is the map.

## Shape of the system

| Part | Location | What it does |
|---|---|---|
| Staff web app | `apps/web` | React and TypeScript. Queue, referral detail, patients, booking. Calls the API through one client. |
| API | `apps/api` | Express and TypeScript. Modular monolith with ports and adapters. |
| Domain | `apps/api/src/domain` | Referral lifecycle, ownership rules, statuses. No framework or database imports. |
| Application | `apps/api/src/application` | Use cases that call domain rules and repository ports. |
| Infrastructure | `apps/api/src/infrastructure` | In-memory and PostgreSQL repositories, JWT, password hashing, privacy logger. |
| Interfaces | `apps/api/src/interfaces` | HTTP routes, auth and role middleware. |
| Demo data | `apps/api/src/seed` | Fictional seed generator, used with `DEMO_DATA=1`. |
| Database | PostgreSQL, via Docker Compose | Migrations run on startup. |

## Key decisions

- [0001 Hexagonal architecture](docs/decisions/0001-hexagonal-architecture.md)
- [0002 In-memory persistence first](docs/decisions/0002-in-memory-persistence-first.md)
- [0003 Token-based authentication](docs/decisions/0003-token-based-authentication.md)

Rules that bind every change are in [`docs/assumptions.md`](docs/assumptions.md).

## Request flow

```
Staff browser -> Vite proxy (/api) -> Express router -> auth and role check
             -> application service -> domain rule -> repository port
             -> in-memory or PostgreSQL adapter
```

## Where to read next

- `docs/architecture/architecture.md`: components in detail
- `docs/architecture/security.md`: privacy, roles and audit
- `docs/architecture/deployment.md`: running and deploying
- `docs/api/endpoints.md`: the API contract
