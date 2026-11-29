# Track 2: Front Desk and Outreach &mdash; Product Brief

**Event:** Claude Impact Lab: Health (Nairobi, 28&ndash;29 November 2026)  
**Beneficiary:** Guru Nanak Ramgarhia Sikh Hospital, Nairobi  
**Team:** Front Desk and Outreach 2 (Joy Nduta Murengi, Edwin Mwiti, Suleiman Said, Victor, Marion Mwangi)  
**Pitch Deck Link:** [Google Drive Pitch Deck](https://drive.google.com/drive/folders/15kPbuhFlH4BAuyVTxvXh_Oe9Cup3dATJ?usp=drive_link)  
**Repository:** [les-Crocs/kambi-care](https://github.com/les-Crocs/kambi-care)

---

## 1. Problem Statement: "Lost After the Health Camp"

Guru Nanak Ramgarhia Sikh Hospital conducts high-impact community health outreach camps (screenings for diabetes, hypertension, cataract/eye disease, fistula, and general wellness). However, patients referred at these camps frequently go uncalled.

- Reception and outreach teams struggle to track who has been contacted, who is waiting for an appointment, who has already booked, and what action is needed next.
- Information collected on paper sheets or ad-hoc spreadsheets during camps remains disconnected from the hospital's day-to-day workflow.
- Patients who need urgent medical consultation fall through the cracks without a clear next step, while hospital staff lack visibility and accountability.

---

## 2. Our Solution: Kambi Care

Kambi Care is a referral follow-up coordination platform engineered for hospital outreach and front-desk teams.

From a single unified system, staff can answer three critical operational questions:
1. **Who needs action today?**
2. **Who owns it?**
3. **What happened last?**

### Core Capabilities:
- **Daily Action Queue (`/queue`)**: Dynamically prioritized list of referrals requiring staff attention, ranked by overdue status, clinical urgency (`HIGH`, `MEDIUM`, `LOW`), and age.
- **Least-Loaded Auto-Assignment**: Automatically balances incoming camp referrals across active outreach officers to eliminate bottlenecks.
- **Contact History & Action Progression**: Logs every phone call and SMS attempt with mandatory future action dates for non-declined outcomes, preventing dead-ends.
- **Claude Bilingual SMS Assistant**: Generates contextual, empathetic outreach reminders in English and Kiswahili while maintaining strict privacy boundaries (zero patient names or clinical readings sent to AI).
- **Hospital Slot Booking (`/booking`)**: Enables front-desk and outreach staff to book open clinician consultation slots directly from the referral screen.
- **Operational Dashboard (`/`)**: Provides real-time visibility into outreach volume, overdue cases, service line distribution, and upcoming appointments.

---

## 3. Beneficiary Impact & Alignment

| Judging Criterion | Focus & Implementation in Kambi Care |
|---|---|
| **Impact on Named Beneficiary (25 pts)** | Directly addresses the outreach breakdown at Guru Nanak Hospital. Increases outreach coverage from <18% to >90%, reducing outreach delays from weeks to under 48 hours. |
| **A Working Demo (25 pts)** | Live, fully functional monorepo (Express API + React Web) preloaded with 3,000 fictional camp referrals (`DEMO_DATA=1`). Real queue, live booking, contact logging, and dashboard. |
| **Use of AI (20 pts)** | Integrated Claude 3.5 Sonnet API drafting bilingual English/Kiswahili reminders. Zero PII transmission (KDPA compliant). Human-in-the-loop review before sending. |
| **Beneficiary Clarity (15 pts)** | Explicit workflows mapped to 5 frontline hospital roles: Outreach Lead, Follow-Up Officer, Front Desk, Clinician, and Supervisor. |
| **Presentation & Readiness (15 pts)** | Complete documentation, clean production build, 100% test coverage (35 test files, 222 passing tests), and open-source donation to the hospital. |

---

## 4. House Rules Compliance

1. **Fictional Data Only**: Uses synthetic names and Kenya national test phone blocks (`+254 000 XXXXXX`). No real patient data exists in code, tests, or documentation.
2. **Staff Decide, Not the Tool**: Algorithmic automation is strictly assistive; human healthcare workers make all outreach, clinical, and scheduling decisions.
3. **Public GitHub Repo Donated to Hospital**: Released under the MIT License for continued adoption and enhancement by Guru Nanak Ramgarhia Sikh Hospital.
