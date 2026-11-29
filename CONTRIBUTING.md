# Contributing

Thanks for helping. Read [`docs/assumptions.md`](docs/assumptions.md) and [`ARCHITECTURE.md`](ARCHITECTURE.md) before your first change.

## Ground rules

- **Fictional data only.** Never commit real patient data, real phone numbers, or screenshots containing them. Seed data must use the unallocated `+254 000` block.
- **No patient names or measurements in logs.**
- **Decisions in `docs/assumptions.md` are binding.** If your change conflicts with one, ask first.

## Branches

- `main`: release branch. Only promoted from `develop`.
- `develop`: integration branch. All work merges here.
- `feature/<name>`, `fix/<name>`, `chore/<name>`, `docs/<name>`: your work.

Start from the latest `develop`:

```bash
git checkout develop && git pull
git checkout -b feature/<short-name>
```

## Commits

Use Conventional Commits, one logical change per commit:

```
feat(queue): show overdue indicator
fix(api): return 403 for non-owner contact attempts
test(seed): cover camp focus rule
docs(api): document booking response
```

Do not add AI attribution, co-author trailers or "generated with" footers to commits or pull requests. A CI check fails any PR that has them.

## Pull requests

1. Push your branch and open a PR into `develop`.
2. Fill in the PR template: purpose, tests, contract changes, checklist.
3. CI must be green.
4. One review from the other team (backend reviews frontend and the reverse).
5. Victor merges into `develop`. Nobody pushes directly to `main` or `develop`.

Keep PRs small. If a PR changes `docs/api/endpoints.md`, both teams review it.

## Running locally

```bash
npm install
DEMO_DATA=1 npm run dev:api              # API on http://localhost:3000
npm run dev --workspace apps/web         # frontend on http://localhost:5173
npm test                                 # API and web tests
npm run typecheck                        # both workspaces
```

With PostgreSQL: `docker compose up -d postgres`, then add `STORAGE_DRIVER=postgres` and `DATABASE_URL` as in [`docs/architecture/deployment.md`](docs/architecture/deployment.md).

## Style

- Format with `npm run format`, lint with `npm run lint`. Both are available but not yet enforced in CI.
- TypeScript strict mode. Avoid `any`; the lint rule flags it.
- Keep business rules in `domain/`, not in routes or database code.
