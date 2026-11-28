# kambi-care

Follow-up coordination for patients referred at community health camps.

**Problem (Track 2, Claude Impact Lab: Health, Nairobi):** referrals from health camps (diabetes, blood pressure, eye, fistula and others) go uncalled. Staff cannot see who is booked and who is still waiting, and a lot of camp data is collected but lost.

**Our answer (MVP):** every referral gets an owner, a status, a next action and a contact history. A "today" queue shows who needs action. Staff record calls and SMS, and book slots.

## Context for contributors
Decisions the team has agreed are in `docs/assumptions.md`. Read it before you build. It is binding.

## Rules we work by
- Fictional data only. No real patient data, ever.
- Staff decide. The tool records and prompts; it never makes clinical decisions.
- Works on a closed network. No third-party calls at runtime.
- Open source, donated to the hospital.

## Layout
```
apps/api/     Express + TypeScript API (in-memory data for now)
apps/web/     Staff web app (frontend pair scaffolds this)
docs/api/     API contract. Agree changes here first.
docs/product/ Problem brief and decisions
.github/      CI and PR template
```

## Run it
```bash
npm install
npm run dev:api        # http://localhost:3000/health
npm test
npm run typecheck
```

## Branches and PRs
- `main` is protected. `develop` is the integration branch. Both are protected.
- Work on `feature/<short-name>` (or `fix/`, `chore/`, `docs/`) and open a PR into `develop`.
- One approving review and green CI to merge. Nobody pushes directly to `main` or `develop`.
- Commit style: `feat(queue): ...`, `test(api): ...`, `docs(api): ...`.
