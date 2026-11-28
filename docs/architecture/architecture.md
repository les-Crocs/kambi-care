# KambiCare System Architecture

## Overview
KambiCare is a community health outreach management and referral tracking platform designed for health camps (such as diabetes, hypertension, eye, and fistula screenings) in Kenya. It ensures referrals are tracked to completion and answers the core operational question:
> **"Who needs action today, who owns it, and what happened last?"**

```
           +----------------------------------------------+
           |                 Staff PWA / UI               |
           |             (Follow-up Workbench)            |
           +----------------------------------------------+
                                  |
                                  | HTTPS / REST (JWT Bearer)
                                  v
+------------------------------------------------------------------+
|                           KambiCare API                          |
|                                                                  |
|   [Interfaces / HTTP]                                            |
|   - Auth Router (/auth/login, /auth/me)                          |
|   - Referral Router (/queue/today, /referrals, /booking)         |
|   - Patient Router (/patients)                                   |
|   - Camp Router (/camps, /visits, /screenings)                   |
|   - Slot Router (/slots)                                         |
|   - Middlewares: Auth, RBAC, Ownership Check, Privacy Logger     |
|                                                                  |
|   [Application Services]                                         |
|   - AuthApplicationService                                       |
|   - ReferralApplicationService                                   |
|   - PatientApplicationService                                    |
|   - CampApplicationService                                       |
|   - SlotApplicationService                                       |
|                                                                  |
|   [Domain Model]                                                 |
|   - Referral Aggregate, Patient, Camp, Screening, Slot, User     |
|   - Domain Rules, Status Lifecycles, Ownership & Permissions     |
|                                                                  |
|   [Infrastructure Adapters]                                      |
|   - In-Memory Repositories (Fast Dev & Unit Tests)               |
|   - PostgreSQL Repositories (ACID Durable Persistence)           |
|   - JWT Token Service & Crypto Password Hashing                  |
|   - Privacy-Preserving Logger (PII Sanitization)                 |
|   - Bilingual Notification Stubs (English / Kiswahili)           |
+------------------------------------------------------------------+
                                  |
                  +---------------+---------------+
                  |                               |
                  v                               v
      +------------------------+      +------------------------+
      |  In-Memory Collections |      |  PostgreSQL Database   |
      |   (Dev & Contract Test)|      |  (Schema DDL Migrated) |
      +------------------------+      +------------------------+
```

## Architectural Principles
1. **Ports and Adapters**: Clean separation between core domain logic and external infrastructure (databases, Express, notification gateways).
2. **Generic Service Lines**: Rather than hardcoding camp types into code, campaigns and referrals carry a configurable `serviceLine` attribute.
3. **Data Protection & Privacy by Design**: Automated PII masking in logs; consent tracking; full audit trails recording actor identity and role.
4. **Behavioral Parity**: Both In-Memory and PostgreSQL storage adapters implement the identical contract and are validated by a shared contract test suite.
