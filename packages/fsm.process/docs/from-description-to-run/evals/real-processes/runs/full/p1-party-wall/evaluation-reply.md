I scored this Formalize3 run **17/24**. The compiled library is valid and runs the same way twice. Points were lost mainly on which paths it ships and on things the source asks for that the model leaves out.

```json
{ "scores": { "C1": 3, "C2": 1, "C3": 1, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2 }, "total": 17, "C9": "n/a" }
```

C9 does not apply because there are no agent states, so there is also no tier, effort or agent prompt to judge.

## What I reran
- **Default `check.sh`:** it stops at `LAYERS FAILED` on both copies and runs no path. The only finding is `NO CASE … counterLate`, a false alarm: a shipped path takes that event.
- **Real timers, layer checks off:** 50 of 59 paths pass on one copy. The other 9 wait on real 10 or 14-day timers.
- **Timers shortened with the compiler's `short.ts`:** 59 of 59 pass on both copies, and all 565 shared and data files compared are identical.
- **My own probe paths:** 8 of 8 end `done`, including cases the shipped paths miss. They check only the end.

## Three findings that matter most
1. **No shipped path finishes the work after a dispute or counter notice.** All 10 paths that reach a works award, and all 4 that answer a counter notice, end `givenUp` or `notAllowedAsPlanned`. Only 4 of the 7 expected ends are covered, although my probes show the chart can do the two dispute and counter-notice ones.
2. **Parts of the source are missing.** No step has the neighbour pay their share, and the workmen are not a role. None of the review readers reported either gap.
3. **The false `counterLate` alarm blocks every path** in the skill's default check.

## What the model could not express
- **Declared departures:**
  - A form goes to a role, not a person, so two surveyors share one form and their exchange of terms is lost.
  - No step can read today's date.
  - Days spent in a dispute are not counted one by one.
- **Not declared:** there is no calendar arithmetic. A notice dated 2026-12-31 shows "First day allowed: 2027-02-31".
- **Asked by the source but missing or limited:**
  - Scotland has no way out; it is marked out of scope with a reason.
  - Damage, and any new need for access, cannot be raised during the works.
  - The owner cannot give up while others are answering.

## Top three changes
Paths are under `formalize3/`.

1. **`compiler/routes.ts` and `compiler/simulate.ts`:** for each child end, generate a path that goes on to the successful end, and report a missing one as a finding (C2).
2. **`writer/GUIDE.md` and `compiler/completeness.ts`:** list every person and duty in the source, each with a step or an out-of-scope line, and check it (C3).
3. **`model.schema.json` and `compiler/model.ts`:** let a form address a named person, and add a month helper that stops at the month's end (C4 and the wrong date).

`evaluation.md` and `evaluation.json` are in the work folder. I changed nothing in the repository and made no commits.
