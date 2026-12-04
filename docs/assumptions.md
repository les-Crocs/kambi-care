# System Assumptions & Resolution Log

## Open Questions & Assumptions Log

### A-01: Service Line Configuration
- **Assumption**: Camps are not hard-coded to specific diseases. Instead, each referral and camp carries a generic `serviceLine` (`DIABETES`, `HYPERTENSION`, `EYE`, `FISTULA`, etc.).
- **Resolution**: Implemented as string/enum configuration on camps, referrals, screenings, and appointment slots.

### A-02: Bilingual Notification Templates
- **Assumption**: Patient outreach reminders support English and Kiswahili.
- **Resolution**: Supported via `preferredLanguage` (`en` | `sw`) on patient registration and template selection. Sensitive clinical readings are excluded from SMS texts to protect privacy on shared family phones.

### A-03: Demo SMS Transmission
- **Assumption**: Do not send live SMS messages during tests and standard CI runs to prevent external billing and delivery failures.
- **Resolution**: `StubNotificationService` records formatted notification logs for staff verification. A demo exception allows live SMS delivery via a Twilio adapter when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM` are explicitly set; this Twilio call is the only third-party runtime call in the system.

### A-22: Authentication, Authorization & Ownership Rules
- **Assumption**: API operations must enforce authenticated user identities and role gates. A Follow-up Officer cannot modify or log calls against another officer's assigned referral without explicit reassignment.
- **Resolution**:
  - Implemented JWT token authentication replacing `x-actor-id`.
  - Implemented role guards for 5 hospital roles (`OUTREACH_LEAD`, `CLINICIAN`, `FRONT_DESK`, `FOLLOW_UP_OFFICER`, `SUPERVISOR`).
  - Implemented 403 `NOT_CURRENT_OWNER` protection when an officer attempts to operate on unowned referrals.
  - Implemented full role test coverage in `test/rolesAndSecurity.test.ts`.

### A-23: Persistence Continuity
- **Assumption**: Data must survive server restarts in pilot deployments without requiring schema rebuilds.
- **Resolution**: PostgreSQL DDL migration runner and database adapters with connection pooling.

### A-24: Status Model Validation
- **Decision**: The hospital does not validate the referral statuses. The team designs the model using DDD from the Track 2 workflow.
- **Resolution**: Statuses (`NEW`, `CONTACT_ATTEMPTED`, `BOOKED`, `ATTENDED`, `UNREACHABLE`, `DECLINED`, `CLOSED`) stay as implemented. They remain configurable so later changes need no rewrite.

### A-25: Camp Data Fields
- **Decision**: Keep the current camp and patient fields for the hackathon. Make them configurable so the hospital can change them later.
- **Resolution**: Fields follow the domain model (`name`, `age`, `phoneNumber`, `camp date`, reading and referral reason). Field definitions live in configuration, not hard-coded UI.

### A-26: Bilingual Outreach
- **Decision**: Support English and Kiswahili for outreach, chosen per patient.
- **Resolution**: `preferredLanguage` (`en` | `sw`) on each patient selects the template language for both SMS and call notes.

### A-27: Referral Access
- **Decision**: Nurses and other relevant staff can see referrals. Access follows the role rules already built.
- **Resolution**: Role-based access as implemented under A-22. No new access model is added for the demo.

### A-28: Demo Messaging Scope
- **Decision**: Demonstrating capability matters more than full delivery. Log every SMS attempt and show a stubbed send, as in A-03.
- **Resolution**: Automated test suites use the stub adapter with zero outbound network calls. Under the demo exception, when Twilio credentials are configured in `.env`, staff actions send real SMS exclusively to verified trial phones (team phones, since seed data is fictional), and the delivery status returned by Twilio is recorded in the referral's communication history. The Twilio call is the only third-party runtime call.

### A-29: Demo Recording Owner (Open)
- **Decision**: Not yet assigned. Name one owner before the freeze. Write the demo script last, after the flow works.
- **Resolution**: Open item. Tracked in the team's demo plan.

### A-30: Scope Boundary and Camp Record Ownership
- **Decision**: Track 2 covers only the KambiCare staff tool: the referral queue, ownership, status, next action and contact history. A public camp discovery and registration platform is outside Track 2 and out of scope for this repo.
- **Decision**: Hospitals own their camp records. The camps platform is the system of record for camps. KambiCare is the after-camp follow-up system and refers to camps by ID. It does not hold or edit camp records.
- **Decision**: For public registrations, the hospital is the data controller. It holds the consent wording and the data processing agreement (DPA). Any platform that collects registrations processes them only on the hospital's instructions.
- **Resolution**: No change to the current build. Public registration is not implemented in this repo. Before any public registration goes live, the hospital must have signed the DPA and approved the consent wording. Camp records stay with the hospital's data, held by the camps platform. KambiCare receives camp IDs and, after consented handoff, pre-attendance records, not clinical data.
- **Status**: Draft, for review by the team before it is treated as binding.
