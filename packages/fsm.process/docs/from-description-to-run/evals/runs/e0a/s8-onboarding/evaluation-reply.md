The s8-onboarding session scores **19 / 24**. The charts are valid and end where they should, but one modelling flaw and two bugs in the path generator cost it points. I wrote `evaluation.md` and `evaluation.json` into the work folder; I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2 },
  "total": 19, "C9": "n/a (no agent states)" }
```

**C2 is a judgement call.** Nine of the 10 minimum paths have a file whose run ends as expected, but two of those (escalation with a new date, escalation cancelled) fail their own child-count check. I scored on the rubric's literal test, `ended (<expected event>)`. Counting only full passes (7 of 10), C2 would be 1 and the total 18.

## Reruns
- **Shortened timers:** 39 of 52 paths pass on both copies, with identical traces once run ids, home paths and timestamps are masked. All 13 failures end as expected and fail only on the `TeamSetup` child count.
- **Folder as delivered:** 12 pass, 36 don't end and 4 fail on the child count, the same on both copies. The 36 stop at real timers set for 2027.
- **Changes to your procedure:** I ran the two copies at the same time, not one after the other, and capped each path at 30 s on the delivered folder.

## The three findings that matter most
1. **The Head of People's decision has no effect until the late teams stop.** I tested a cancel and a moved date with a late team staying silent. Both times the run stayed in `WorkAndDecision`, where the late team's form stays open until the old day one.
2. **The path generator miscounts children.** It leaves out children started by other children. That causes all 13 failures, the `unverified` end, and a wasted Fix visit.
3. **Withdrawal during the parallel work is untested.** The generated path numbered its undo answers wrongly and was dropped, noted only in `logs/speculative.txt`. With the numbers corrected, the run ends `cancelled`, so the chart is right.

## What the model could not express
- **Declared as departures:**
  - Retrying the "next working day" became a fixed one-day wait.
  - Public holidays are not counted.
  - Forms go to roles, not to a named person.
  - Nothing checks that an assigned buddy is from the team.
- **Not declared:**
  - A join cannot end on one deciding child and withdraw the others.
  - Three different child processes cannot share one join, so `TeamSetup` is one process that switches by team.

## Top three changes to Formalize3
Files are under `formalize3/`.

| Change | File | Would raise |
| --- | --- | --- |
| Count children of children, and number children correctly after a withdrawal | `compiler/simulate.ts` | C2, C8 |
| Let a join end on a named child end and withdraw the rest | `model.schema.json`, `compiler/chart.ts` | C3, C4 |
| Allow one spawn of several fixed processes with a single join | `model.schema.json`, `compiler/chart.ts`, `writer/GUIDE.md` | C4 |
