# Track 2: Front desk and outreach

Source: "Claude Impact Lab: Health" slides (Nairobi, 28 Nov 2026) and the team's handwritten memo.

## The problem we solve
"Lost after the health camp": referrals from any camp type (diabetes, blood pressure, eye, fistula, and others) go uncalled. Staff cannot tell who is booked and who is waiting. A lot of data is collected, then lost.

The design must be generic: a referral carries a `serviceLine` (for example `DIABETES`, `HYPERTENSION`, `EYE`, `FISTULA`) rather than hard-coded camp types. Service lines are configuration, not code.

Memo ideas to keep in scope: after a camp, the manager can run automated follow-up by SMS or call. Also noted and **deferred**: after-care, lifestyle change tracking.

## Success test (the one demo question)
From a single screen, staff can answer: *who needs action today, who owns it, and what happened last?*

## Judging (out of 100)
| Criterion | Points |
|---|---|
| Task improvement | 30 |
| Accuracy | 25 |
| Privacy and staff review | 20 |
| Usability | 15 |
| Cost and upkeep | 10 |

## Hackathon rules that bind us
- Fictional data only.
- Open source, donated to the hospital.
- Staff decide, not the tool.
- Hand-in by 5:00 AM: repo + 2-minute recording.

## Open questions for the hospital (assumptions until confirmed)
- Which camp data fields are collected per referral? (Assume: name, age, phone, camp date, reading, referral reason.)
- Which SMS language(s)? (Assume English and Kiswahili templates, staff choose.)
- Who may see referrals? (Assume: front desk and outreach staff only.)
- Do we send SMS in the demo? (Assume: no. Record the attempt only, show a stub.)
