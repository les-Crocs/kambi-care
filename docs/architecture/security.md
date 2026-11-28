# Security, Privacy & Compliance Architecture

## 1. Regulatory Context (Kenya Data Protection Act, 2019 & ODPC)
Health data constitutes sensitive personal data under the Kenya Data Protection Act (KDPA) 2019 and the Office of the Data Protection Commissioner (ODPC) Guidance Notes.

KambiCare enforces core data protection principles:
- **Lawful Purpose & Consent**: Patients explicitly provide consent during registration (`consentToContact: true`).
- **Data Minimization**: Intake collects only necessary demographic and triage data (name, phone, language, service line, and clinical readings).
- **Access Control & RBAC**: Strict separation of duties across 5 defined roles.

---

## 2. Role Definitions & Permissions Matrix

| Route / Capability | Camp Coordinator | Clinician | Front Desk | Follow-up Officer | Supervisor |
|---|:---:|:---:|:---:|:---:|:---:|
| `POST /auth/login`, `GET /auth/me` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `GET /queue/today`, `GET /referrals` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `GET /referrals/:id` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `POST /patients`, `GET /patients` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `POST /camps` | ✓ | ✗ | ✗ | ✗ | ✓ |
| `POST /camps/:id/visits` | ✓ | ✓ | ✓ | ✗ | ✓ |
| `POST /camps/:id/screenings` | ✗ | ✓ | ✗ | ✗ | ✓ |
| `POST /referrals` (Create) | ✓ | ✓ | ✗ | ✗ | ✓ |
| `POST /referrals/:id/contact-attempts` | ✓ | ✗ | ✗ | ✓ (Owned only) | ✓ |
| `POST /referrals/:id/booking` | ✓ | ✗ | ✓ | ✓ (Owned only) | ✓ |
| `POST /referrals/:id/assign` | ✓ | ✗ | ✗ | ✗ | ✓ |
| `PATCH /referrals/:id/status` | ✓ | ✓ | ✓ | ✓ (Owned only) | ✓ |
| `GET /audit-logs` | ✓ | ✗ | ✗ | ✗ | ✓ |

---

## 3. Ownership Enforcement (Resolving Assumption A-22)
When a user authenticated as `FOLLOW_UP_OFFICER` attempts to record a contact attempt, book a slot, or modify the status of a referral:
- The system checks if `referral.assignedOfficerId` matches the officer's `userId`.
- If assigned to another officer, the request fails with **HTTP 403 `NOT_CURRENT_OWNER`**.
- `SUPERVISOR` and `CAMP_COORDINATOR` roles have override permissions and can reassign or act on behalf of any officer.

---

## 4. Privacy-Preserving Logging & Redaction
In compliance with privacy standards, application logs **must never leak patient names, telephone numbers, or clinical measurements**:
- The `PrivacyLogger` automatically redacts sensitive keys:
  - `firstName`, `lastName`, `name`, `patientName` -> `[REDACTED]`
  - `phoneNumber`, `alternativePhone`, `phone` -> `[REDACTED]`
  - `systolicBP`, `diastolicBP`, `bloodGlucoseMmolL`, `glucose` -> `[REDACTED]`
  - `password`, `token`, `authorization` -> `[REDACTED]`
- Request logger records HTTP method, route, and sanitized query params, but suppresses sensitive request bodies.

---

## 5. Audit Logging Trail
Every critical action generates a permanent immutable audit record:
- Authenticated `actorId` and `actorRole`
- Action type (`CREATE_PATIENT`, `CREATE_REFERRAL`, `ASSIGN_REFERRAL`, `RECORD_CONTACT_ATTEMPT`, `BOOK_SLOT`, `UPDATE_STATUS`)
- Target entity type and ID
- Timestamp
