# System Assumptions & Resolution Log

## Open Questions & Assumptions Log

### A-01: Service Line Configuration
- **Assumption**: Camps are not hard-coded to specific diseases. Instead, each referral and camp carries a generic `serviceLine` (`DIABETES`, `HYPERTENSION`, `EYE`, `FISTULA`, etc.).
- **Resolution**: Implemented as string/enum configuration on camps, referrals, screenings, and appointment slots.

### A-02: Bilingual Notification Templates
- **Assumption**: Patient outreach reminders support English and Kiswahili.
- **Resolution**: Supported via `preferredLanguage` (`en` | `sw`) on patient registration and template selection. Sensitive clinical readings are excluded from SMS texts to protect privacy on shared family phones.

### A-03: Demo SMS Transmission
- **Assumption**: Do not send live SMS messages during tests and demo runs to prevent external billing and delivery failures.
- **Resolution**: `StubNotificationService` records formatted notification logs for staff verification.

### A-22: Authentication, Authorization & Ownership Rules
- **Assumption**: API operations must enforce authenticated user identities and role gates. A Follow-up Officer cannot modify or log calls against another officer's assigned referral without explicit reassignment.
- **Resolution**:
  - Implemented JWT token authentication replacing `x-actor-id`.
  - Implemented role guards for 5 hospital roles (`CAMP_COORDINATOR`, `CLINICIAN`, `FRONT_DESK`, `FOLLOW_UP_OFFICER`, `SUPERVISOR`).
  - Implemented 403 `NOT_CURRENT_OWNER` protection when an officer attempts to operate on unowned referrals.
  - Implemented full role test coverage in `test/rolesAndSecurity.test.ts`.

### A-23: Persistence Continuity
- **Assumption**: Data must survive server restarts in pilot deployments without requiring schema rebuilds.
- **Resolution**: PostgreSQL DDL migration runner and database adapters with connection pooling.
