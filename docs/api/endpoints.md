# API contract (DRAFT, agree before implementing)

Base URL: `http://localhost:3000`. JSON in and out. Errors use `{ "error": { "code": "SOME_CODE", "message": "..." } }`.

Status legend: **Live** = implemented and tested. **Proposed** = agreed in review, not built yet.

## Health

| Method | Path | Status | Response |
|---|---|---|---|
| GET | `/health` | Live | `200 { "status": "ok" }` |

## Track 2: camp follow-up (proposed)

Each referral is one patient needing follow-up after a camp. Every referral has a `serviceLine` (for example `DIABETES`, `HYPERTENSION`, `EYE`, `FISTULA`), loaded from configuration.

| Method | Path | Status | Purpose |
|---|---|---|---|
| GET | `/referrals?status=&camp=` | Proposed | List referrals for the outreach desk |
| GET | `/referrals/:id` | Proposed | One referral with contact history and booking |
| GET | `/queue/today` | Proposed | Referrals needing action today, with count (`{ "count": 12, "items": [...] }`) |
| POST | `/referrals/:id/contact-attempts` | Proposed | Record a call or SMS. Body: `{ channel: "call" or "sms", outcome, note?, nextActionDueOn? }` |
| GET | `/slots?from=&to=` | Proposed | Free clinic slots (for booking) |
| POST | `/referrals/:id/booking` | Proposed | Book a slot. Body: `{ slotId }` |

Referral status values to validate with the hospital before coding: `NEW`, `CONTACT_ATTEMPTED`, `BOOKED`, `ATTENDED`, `UNREACHABLE`, `DECLINED`.

## Rules for changing this file

1. Change the contract in its own PR, or in the same PR as the code that uses it, and say so in the PR title.
2. Frontend and backend both review contract PRs.
3. Never add a field to the contract that no screen or test needs.
