# API Contract & Endpoint Specification

Base URL: `http://localhost:3000`. JSON in and out.
Errors use standard JSON format:
```json
{
  "error": {
    "code": "SOME_CODE",
    "message": "Human-readable message"
  }
}
```

Status legend: **Live** = implemented and verified with automated tests.

---

## 1. System & Health

| Method | Path | Status | Response |
|---|---|---|---|
| `GET` | `/health` | Live | `200 { "status": "ok" }` |

---

## 2. Authentication

| Method | Path | Status | Purpose | Required Role |
|---|---|---|---|---|
| `POST` | `/auth/login` | Live | Authenticate user, returns `{ token, user }` | Public |
| `GET` | `/auth/me` | Live | Returns authenticated user profile | Any authenticated staff |

---

## 3. Track 2: Outreach Follow-Up & Referrals

| Method | Path | Status | Purpose | Required Role |
|---|---|---|---|---|
| `GET` | `/queue/today` | Live | Referrals needing action today, with count (`{ "count": 12, "items": [...] }`) | All staff |
| `GET` | `/referrals?status=&camp=&serviceLine=&assignedOfficerId=` | Live | Filter and list referrals | All staff |
| `GET` | `/referrals/:id` | Live | Referral details, patient info, contact history, booking | All staff |
| `POST` | `/referrals` | Live | Create clinical referral | `CLINICIAN`, `CAMP_COORDINATOR`, `SUPERVISOR` |
| `POST` | `/referrals/:id/contact-attempts` | Live | Record call or SMS attempt (`{ channel, outcome, note?, nextActionDueOn? }`) | `FOLLOW_UP_OFFICER` (Owned), `CAMP_COORDINATOR`, `SUPERVISOR` |
| `POST` | `/referrals/:id/booking` | Live | Book appointment slot (`{ slotId }`) | `FRONT_DESK`, `FOLLOW_UP_OFFICER` (Owned), `CAMP_COORDINATOR`, `SUPERVISOR` |
| `POST` | `/referrals/:id/assign` | Live | Assign follow-up officer (`{ officerId }`) | `CAMP_COORDINATOR`, `SUPERVISOR` |
| `PATCH` | `/referrals/:id/status` | Live | Update status (`{ status, reason? }`) | Staff (Ownership enforced) |

---

## 4. Clinic Appointment Slots

| Method | Path | Status | Purpose | Required Role |
|---|---|---|---|---|
| `GET` | `/slots?from=&to=&serviceLine=` | Live | List unbooked clinic slots | All staff |
| `POST` | `/slots` | Live | Create clinic slot | `CAMP_COORDINATOR`, `SUPERVISOR` |

---

## 5. Patients & Camps

| Method | Path | Status | Purpose | Required Role |
|---|---|---|---|---|
| `GET` | `/patients?q=` | Live | Search patient directory | All staff |
| `GET` | `/patients/:id` | Live | View patient record | All staff |
| `POST` | `/patients` | Live | Register patient intake | All staff |
| `GET` | `/camps` | Live | List outreach camps | All staff |
| `POST` | `/camps` | Live | Create outreach camp | `CAMP_COORDINATOR`, `SUPERVISOR` |
| `GET` | `/camps/:id` | Live | View camp details | All staff |
| `POST` | `/camps/:id/visits` | Live | Record patient attendance | `FRONT_DESK`, `CLINICIAN`, `CAMP_COORDINATOR`, `SUPERVISOR` |
| `POST` | `/camps/:id/screenings` | Live | Record triage vitals/screenings | `CLINICIAN`, `SUPERVISOR` |

---

## 6. Claude AI Healthcare Operations Assistant

| Method | Path | Status | Purpose | Required Role |
|---|---|---|---|---|
| `POST` | `/claude/draft-message` | Live | Drafts culturally tailored English/Kiswahili SMS (`{ referralId, templateType?, language? }`) | Staff (`FOLLOW_UP_OFFICER`, `FRONT_DESK`, `CLINICIAN`, `CAMP_COORDINATOR`, `SUPERVISOR`) |
| `POST` | `/claude/summarize-referral` | Live | Executive administrative overview: what happened last and next operational action (`{ referralId }`) | All authenticated staff |
| `GET` | `/claude/operational-insights` | Live | Camp manager outreach bottleneck analysis and actionable recommendations | `CAMP_COORDINATOR`, `SUPERVISOR` |

---

## 7. Audit Logs

| Method | Path | Status | Purpose | Required Role |
|---|---|---|---|---|
| `GET` | `/audit-logs?actorId=&entityType=&entityId=` | Live | Query immutable security audit log | `CAMP_COORDINATOR`, `SUPERVISOR` |

## Sign-off

Approval means: the routes, fields, status values and role rules in this file are agreed. Changes after approval need a new PR that both teams review.

| Team | Reviewer | Approved (date) |
|---|---|---|
| Backend | Edwin420s | 2026-11-29 |
| Frontend | Suleiman / Joy | 2026-11-29 |
