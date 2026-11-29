# Kambi Care

**Referral Follow-Up Coordination Platform for Hospital Outreach and Front-Desk Teams**  
*Built for Guru Nanak Ramgarhia Sikh Hospital, Nairobi*  
*Claude Impact Lab: Health &mdash; Track 2: Front Desk and Outreach ("Lost After the Health Camp")*

[![CI](https://github.com/les-Crocs/kambi-care/actions/workflows/ci.yml/badge.svg)](https://github.com/les-Crocs/kambi-care/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Fictional Data Only](https://img.shields.io/badge/Data-Fictional%20Only-green.svg)](#privacy-ethics-and-kdpa-compliance)
[![Pitch Deck](https://img.shields.io/badge/Pitch%20Deck-Google%20Drive-orange.svg)](https://drive.google.com/drive/folders/15kPbuhFlH4BAuyVTxvXh_Oe9Cup3dATJ?usp=drive_link)

---

## One-Line Pitch
**Kambi Care helps hospital outreach teams ensure that patients referred at community health camps are followed up, assigned to staff, contacted, and guided toward their next appointment.**

---

## Table of Contents
1. [The Beneficiary & The Problem](#the-beneficiary--the-problem)
2. [What Kambi Care Does](#what-kambi-care-does)
3. [Key Product Capabilities](#key-product-capabilities)
4. [Clinical Governance & Ethics](#clinical-governance-staff-decide-not-the-tool)
5. [Role-Based Hospital Personas](#role-based-hospital-personas)
6. [Privacy & KDPA Compliance](#privacy-ethics-and-kdpa-compliance)
7. [2-Minute Product Demo Walkthrough](#2-minute-product-demo-walkthrough)
8. [How We Used AI](#how-we-used-ai)
9. [What Works vs What Is Mocked](#what-works-vs-what-is-mocked)
10. [Quickstart & Verification](#quickstart--verification)
11. [Project Handover & Donation](#hospital-donation--handover)

---

## The Beneficiary & The Problem

### The Beneficiary
**Guru Nanak Ramgarhia Sikh Hospital (Nairobi)** conducts regular community health outreach camps across Nairobi and surrounding counties. These camps provide free screenings for chronic illnesses, eye conditions, and specialist care.

The platform serves three frontline hospital user groups:
1. **Outreach & Camp Coordinators**: Leaders planning outreach camps and balancing caseloads across field teams.
2. **Follow-Up Officers**: Dedicated outreach workers contacting referred patients to ensure continuity of care.
3. **Front-Desk & Reception Staff**: Admissions officers booking clinic slots and welcoming camp patients upon arrival.

### The Problem: "Lost After the Health Camp"
During high-volume health camps (screening hundreds of attendees in a single day for diabetes, hypertension, cataract/eye care, or fistula), clinical staff identify patients requiring urgent hospital diagnostic follow-up or surgical consultation.

Historically, this critical handoff broke down:
- **Disconnected Records**: Screenings were captured on paper registers or detached spreadsheets that never reached hospital desks.
- **Unassigned Accountability**: Nobody owned individual patient follow-ups; staff could not see who had been called and who was still waiting.
- **Missed Continuity**: Patients returned home without clear scheduling, and hospital teams had no visibility into uncalled referrals.
- **Language Barriers**: Community members received generic communications rather than personalized follow-up in their preferred language (English or Kiswahili).

**The Result**: Vulnerable patients with elevated blood sugar or severe hypertension went uncontacted until acute complications arose.

---

## What Kambi Care Does

Kambi Care bridges the gap between field outreach and hospital consultation. From a single unified interface, hospital staff can answer three operational questions at any moment:
> **1. Who needs action today?**  
> **2. Who owns it?**  
> **3. What happened last?**

### The Core Follow-Up Loop

```
[ Community Health Camp ]
           │
           ▼
[ Referral Created & Auto-Assigned ] ──► (Balanced to Least-Loaded Officer)
           │
           ▼
[ Daily Action Queue (/queue) ] ───────► (Prioritized by Urgency & Due Date)
           │
           ▼
[ Staff Contact Attempt Form ] ────────► (Call / SMS with Mandatory Next Step)
           │
           ├──► [ Claude Bilingual Assistant ] (Drafts Personalised English/Kiswahili SMS)
           │
           ▼
[ Clinic Slot Picker (/booking) ] ─────► (Direct Hospital Appointment Scheduled)
           │
           ▼
[ Attended Consultation ] ─────────────► (Loop Closed & Documented in Audit Trail)
```

---

## Key Product Capabilities

### 1. Operational Outreach Dashboard
- **Five Key Metric Tiles**: Real-time counts of referrals needing action today, overdue referrals, unowned referrals, appointments booked within 14 days, and attended consultations.
- **Service Line Distribution**: Plain-CSS visual breakdown of referrals across diabetes, hypertension, eye care, fistula, and general medicine.
- **Actionable Tracking Tables**: Direct access to the 10 most overdue referrals and the next 10 upcoming hospital appointments without exposing unnecessary patient identifiers.

### 2. Prioritized Daily Action Queue (`/queue`)
- **Automated Triage Sorting**: Ranks referrals dynamically: `OVERDUE` cases appear first, followed by urgency tiers (`HIGH` &rarr; `MEDIUM` &rarr; `LOW`), then oldest creation date.
- **Service Line & Ownership Filters**: Officers can filter by disease service line or toggle "Assigned to me" to focus on their assigned caseload.
- **Responsive Pagination**: Efficient 50-item paging allows smooth navigation through thousands of active referrals.

### 3. Balanced Auto-Assignment
- When referrals are registered from a camp, Kambi Care automatically assigns them to the **least-loaded active outreach officer**.
- Prevents outreach bottlenecks, eliminates cherry-picking, and guarantees every patient has an accountable staff owner from day one.

### 4. Structured Contact History & Action Progression
- Staff log outreach attempts via **Phone Call** or **SMS**.
- Records precise outcomes: `REACHED`, `NO_ANSWER`, `BUSY`, `WRONG_NUMBER`, `CALLBACK_REQUESTED`, or `DECLINED`.
- **Mandatory Next-Action Dates**: Prevents lost follow-ups by requiring staff to set a valid future action date for any non-declined contact attempt.

### 5. Privacy-Preserving Claude AI Outreach Assistant
- Integrated Claude-assisted reminder drafting on the referral detail screen.
- Generates respectful, tailored SMS reminders in either **English** or **Kiswahili** based on the patient's recorded language preference.
- **Strict Privacy Isolation**: Prompts use referral IDs and language preferences only. **Zero patient names, phone numbers, or clinical measurements are sent to third-party AI endpoints.**

### 6. Integrated Slot Booking (`/booking`)
- Direct clinic slot picker integrated into the referral detail view.
- Front desk and outreach staff can book available clinician slots directly, moving the referral status to `BOOKED` with complete schedule confirmation.

### 7. Patient Directory & Registration
- Debounced patient search by name, phone number, or patient identification number.
- Privacy-first listing displays masked phone numbers (`••• ••• 222`) and explicit consent indicators.
- Simple, validated registration workflow respecting Kenya Data Protection Act standards.

---

## Clinical Governance: Staff Decide, Not the Tool

Kambi Care enforces strict human-in-the-loop decision-making:
- **No Automated Diagnosis**: The platform never diagnoses conditions, calculates clinical risk scores, or suggests medical interventions.
- **Staff Review on Every Message**: Claude drafts SMS reminders, but staff must review, edit if necessary, and approve every outbound message before delivery.
- **Clinical Priority Set by Providers**: Urgency classifications (`HIGH`, `MEDIUM`, `LOW`) originate from clinician screenings at the camp, not algorithmic scoring.
- **Staff-Controlled Scheduling**: Appointments are confirmed through staff dialogue with the patient, respecting patient availability and consent.

---

## Role-Based Hospital Personas

Kambi Care supports five distinct hospital staff roles with tailored permissions:

| Role | Key Permissions & Responsibilities | Demo Account |
|---|---|---|
| **Outreach Lead** | Oversees all outreach camps, monitors team caseloads, reassigns referrals across officers, accesses executive dashboards. | `coordinator@kambicare.org` |
| **Follow-Up Officer** | Manages daily action queue, contacts patients, logs outreach outcomes, uses Claude bilingual SMS drafting, schedules clinic visits. | `officer1@kambicare.org` |
| **Front Desk** | Searches patient records, registers walk-in patients, books clinic consultation slots, confirms patient arrival. | `frontdesk@kambicare.org` |
| **Clinician** | Reviews clinical referral notes, conducts booked consultations, records attendance outcomes. | `doctor@kambicare.org` |
| **Supervisor** | Audits system activity, reviews compliance trails, monitors SLA delivery across service lines. | `supervisor@kambicare.org` |

*Default password for all demo accounts:* `Password123!`

---

## Privacy, Ethics, and KDPA Compliance

Kambi Care is built from the ground up to comply with the **Kenya Data Protection Act (KDPA 2019)**:

1. **Fictional Seed Data Only**:
   - All demo data utilizes synthetic names and Kenya national test phone blocks (`+254 000 XXXXXX`). No real patient information exists in this repository.
2. **Strict Purpose Limitation & Consent**:
   - Patient registration requires explicit, un-pre-ticked `consentToContact` authorization.
3. **Log Sanitization**:
   - Application and HTTP access logs automatically redact patient names, phone numbers, and clinical measurements (`apps/api/src/infrastructure/logging/privacyLogger.ts`).
4. **Third-Party AI Isolation**:
   - Claude assistant requests contain only generic context tokens (`referralId`, `language`). Prompts refer to "the patient" with zero PII exposure.
5. **Masked Phone Numbers**:
   - Directory and queue listings mask phone numbers to prevent unauthorized shoulder surfing in busy reception environments.

---

## 2-Minute Product Demo Walkthrough

Judges and evaluators can experience the full end-to-end follow-up flow in under two minutes:

```bash
# 1. Start the API with 3,000 fictional camp referrals preloaded
DEMO_DATA=1 npm run dev:api

# 2. In a separate terminal, start the web interface
npm run dev:web
```

1. **Log In**: Open `http://localhost:5173`. Click **"Fill Follow-up Officer"** (`officer1@kambicare.org`) and log in.
2. **Review Action Queue**: Open **Queue**. Observe referrals sorted with overdue cases first, clear priority badges, and assigned ownership.
3. **Open a Referral**: Click on any referral card (e.g., a high-priority Diabetes referral) to open the detail view.
4. **Draft an SMS with Claude**: Click **"Draft SMS reminder"**. Toggle between **English** and **Kiswahili**. Observe that the message is tailored and respectful, containing no leaked clinical measurements.
5. **Log a Contact Attempt**: Select channel **Phone Call**, outcome **Reached**, and enter outreach notes.
6. **Book an Appointment**: Open the slot booking panel, pick a free clinic appointment date, and confirm booking. The referral status updates immediately to `BOOKED`.
7. **View the Dashboard**: Switch user to **Outreach Lead** (`coordinator@kambicare.org`) and view `/` to see updated real-time operational counts, service-line CSS charts, and overdue tracking.

---

## How We Used AI

Our team utilized AI in two distinct capacities:

### 1. In-Product AI Capability (Claude 3.5 Sonnet)
- **Problem Solved**: Staff spending excessive time manually typing repetitive SMS reminders, often leading to inconsistent messaging or language barriers.
- **Implementation**: The backend exposes `POST /claude/draft-message`. When triggered, Claude generates culturally appropriate, empathetic bilingual reminder templates in English or Kiswahili.
- **Privacy Architecture**: The prompt is strictly isolated: only referral category and language are provided. Staff review and approve all drafts before dispatch.

### 2. Development Process Assistance (Claude & ChatGPT)
- **Requirements & Workflow Refinement**: Assisted in modeling referral status state machines and mapping hospital outreach bottlenecks.
- **Domain Modeling & Test Architecture**: Supported building domain test cases, repository contracts, and comprehensive Vitest suites.
- **Clinical Boundary Verification**: Assisted in auditing prompts to guarantee zero PII leakage under Kenya Data Protection Act principles.

*All clinical, architectural, and design decisions were made and validated by our human engineering and health domain team.*

---

## What Works vs What Is Mocked

| Capability | Status | Implementation Details |
|---|---|---|
| **Follow-up Action Queue** | **Working** | Real-time sorting, service line filters, 50-item pagination, live status updates. |
| **Referral Lifecycle & State Machine** | **Working** | Domain rules enforcing valid status transitions from `NEW` to `CLOSED`. |
| **Ownership & Auto-Assignment** | **Working** | Dynamic least-loaded officer assignment on camp referral intake. |
| **Role-Based Access Control** | **Working** | JWT authentication, bcrypt/scrypt security, 5 distinct role permission guards. |
| **Claude Bilingual SMS Assistant** | **Working** | Contextual drafting in English and Kiswahili with strict PII omission. |
| **Slot Booking & Scheduling** | **Working** | Real-time slot availability lookup and booking confirmation. |
| **Operational Dashboard** | **Working** | Aggregate metric tiles, CSS bar charts, overdue & appointment lists. |
| **Dual Storage (Memory & Postgres)** | **Working** | In-memory adapter for rapid demo; PostgreSQL migrations with connection pooling. |
| **SMS Delivery** | **Configurable** | Fictional test stub active by default; live SMS sends via Twilio adapter when credentials are set. |
| **Third-Party Hospital EMR Integration** | *Mocked/Out of Scope* | Operates standalone for health camps; HL7/FHIR integration planned for future phases. |

---

## Quickstart & Verification

### Prerequisites
- Node.js 20+
- npm 10+

### Installation & Run
```bash
# Clone the repository
git clone https://github.com/les-Crocs/kambi-care.git
cd kambi-care

# Install dependencies across all workspaces
npm install

# Start API with demo dataset (3,000 fictional camp referrals)
DEMO_DATA=1 npm run dev:api

# Start Web application
npm run dev:web
```

### Run Full Test Suite
```bash
# Typecheck across API and Web
npm run typecheck

# Execute comprehensive test suite (35 test files, 222 tests)
npm test

# Build production assets
npm run build
```

---

## Hospital Donation & Handover

This codebase is developed for and donated to **Guru Nanak Ramgarhia Sikh Hospital** under the open-source **MIT License**.

- **Full Documentation**:
  - [Hospital Product & Operational Guide](docs/product/product-guide.md)
  - [API Endpoint Specification](docs/api/endpoints.md)
  - [System Architecture](ARCHITECTURE.md)
  - [Security & KDPA Compliance](docs/architecture/security.md)
  - [Production Deployment Guide](docs/architecture/deployment.md)
- **Handover Contact**: Team Front Desk and Outreach 2 (`eduedwyn5@gmail.com`)
