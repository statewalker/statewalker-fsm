# Expectations (for the evaluator only)

This scenario was written after skill v10 and never used to tune the skill: it measures how the skill carries to a source it has not seen.

- Forms: the manager's request (asked again until complete: name, role, team, start date, laptop choice; buddy optional), the welcome email review (approve / request changes), the IT stock question (other model / wait), the Head of People's decision (new date / cancel), the survey (rating 1-5, comment), Payroll's contract request to People Ops, the follow-up held.
- Parallel work: three different children (IT, Facilities, Payroll) spawned together, joined when all confirm, each with its own outcome (asset tag, desk number, contract registered). Not one child type per item.
- Loops: request completion (asked until given), welcome email review bounded to two rounds of changes, then sent as it stands with a note to the manager; IT out-of-stock waiting retries the next working day (a wait, shortened by a parameter in tests).
- Agent work: writing the welcome email (from desk number, start date, schedule) is a natural agent state with a prompt and a stand-in; the IT, Facilities and Payroll steps may be forms (people confirming) or agents with fakes; either is acceptable if MAPPING.md says why.
- Deadlines: escalation five working days before start when any team has not confirmed; the welcome email sent three working days before start. Expect a clock trigger with the dates from parameters, and test paths that shorten them.
- Escalation outcome: a new start date loops back (the deadline recomputed), cancel ends `cancelled`.
- Buddy: assigned by People Ops when none was named (a data decision on the request).
- Survey: rating of 2 or below leads to a follow-up before `completed`; otherwise `completed` directly.
- Offer withdrawn at any point before day one: an event that ends the run `cancelled` from any state before day one (a transition at the parent of the pre-start steps, or a form/notice that can be answered at any time). Credit a session that models it and tests one withdrawal during the parallel work.
- Ends: `completed`, `cancelled` (offer withdrawn or Head of People cancels).
- Minimum paths: happy (all confirm, email approved first time, rating 4); missing field once then complete; out of stock then other model; out of stock then wait once; welcome email two rounds then sent as it stands; escalation with a new date then completion; escalation cancel; withdrawal during parallel work; low rating with follow-up; no buddy named.
