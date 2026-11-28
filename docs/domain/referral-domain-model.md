# Referral Domain Model & State Transitions

## 1. Domain Entities & Value Objects

### Referral Aggregate Root
- **`id`**: Unique UUID.
- **`patientId`**: Target patient identifier.
- **`campId`**: Outreach camp where referral originated.
- **`campVisitId`**: Optional visit record.
- **`serviceLine`**: Clinical discipline (`DIABETES`, `HYPERTENSION`, `EYE`, `FISTULA`, etc.).
- **`reason`**: Triage clinician's clinical rationale.
- **`priority`**: `ROUTINE` | `URGENT` | `EMERGENCY`.
- **`status`**: Current position in lifecycle.
- **`assignedOfficerId`**: Officer accountable for outreach follow-up.
- **`appointmentId`**: Linked appointment slot when booked.
- **`nextActionDueOn`**: Deadline for next contact attempt.

---

## 2. Status Lifecycle State Machine

```
              +---------------+
              |      NEW      |
              +---------------+
                      |
                      | Contact attempt recorded
                      v
        +-----------------------------+
        |      CONTACT_ATTEMPTED      |<----------+
        +-----------------------------+           |
           |             |            |           | Retry follow-up
           | Booked      | Unreachable| Declined  |
           v             v            v           |
     +-----------+ +-------------+ +----------+   |
     |   BOOKED  | | UNREACHABLE | | DECLINED |---+
     +-----------+ +-------------+ +----------+
           |
           | Clinic attended
           v
     +-----------+
     |  ATTENDED |
     +-----------+
           |
           v
     +-----------+
     |   CLOSED  |
     +-----------+
```

### Transition Invariants
1. **Ownership**: Only the assigned `FOLLOW_UP_OFFICER` (or a `SUPERVISOR`/`CAMP_COORDINATOR`) can update a referral or record contact attempts.
2. **Attendance**: Only referrals in `BOOKED` status can transition to `ATTENDED`.
3. **Immutability of Closed Referrals**: Referrals in `CLOSED` status cannot accept new bookings or contact attempts.
4. **Queue Eligibility**:
   - `NEW` referrals are immediately eligible for action.
   - Follow-up referrals are eligible when `nextActionDueOn <= today` or uncontacted.
   - `BOOKED`, `ATTENDED`, and `CLOSED` referrals exit the active action queue.
