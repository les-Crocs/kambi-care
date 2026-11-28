# ADR 0003: Stateless JWT Token-Based Authentication & Role Checks

## Status
Accepted (Implements Issue #2 Part B)

## Context
Initial API prototypes used a stub `x-actor-id` HTTP header. This created two serious vulnerabilities: anyone could spoof any identity, and there was no role authorization or token verification. We need robust authentication and role-based access control (RBAC).

## Decision
1. Replace `x-actor-id` with standard HTTP `Authorization: Bearer <token>` signed JWT tokens.
2. Tokens are signed using HMAC-SHA256 with a configurable secret key (`JWT_SECRET`).
3. Payload carries authenticated user metadata: `{ userId, email, role, name, exp, iat }`.
4. Role-based access control middleware (`requireRole(...)`) protects every route, enforcing the 5 standard hospital roles:
   - `CAMP_COORDINATOR`
   - `CLINICIAN`
   - `FRONT_DESK`
   - `FOLLOW_UP_OFFICER`
   - `SUPERVISOR`
5. Ownership validation: When a `FOLLOW_UP_OFFICER` acts on a referral, the referral's `assignedOfficerId` must match the authenticated `actorId` (or 403 `NOT_CURRENT_OWNER` is returned), unless overridden by a `SUPERVISOR` or `CAMP_COORDINATOR`.
6. Passwords are securely hashed using cryptographic scrypt derivation (`crypto.scryptSync`).

## Consequences
- Authenticators cannot be forged without the secret.
- Role checks are enforced on every route.
- Audit entries record the verified, authenticated `actorId` and `role`.
