The Formalize3 output for `s15-learn-to-drive` scores **19 of 24, and C9 passes**. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 2 | 2 | 2 | 2 | 3 | 3 | 2 | **19** | pass |

**How I reran it:** a plain `check.sh` can't finish most paths, because the chart holds a real timer until the 2029 driving test. I stopped that run and used the compiler's own `short.ts` copies, which shorten the timers. All 104 scripted paths passed on both fresh copies with identical traces and files. For C9, two paths with real Claude agents ended as expected, and between them they ran both agent states.

## Three findings that matter most
1. **The retest wait can be bypassed (C3).** After a failed driving test, rebooking checks the 10 working days, but rearranging that new test does not. My probe failed on 2028-01-10, moved the retest to 2028-01-11 and still ended `driving`. The theory test's routes have the same gap.
2. **The hierarchy is flat (C4).** The root has 29 direct children and only two phases. The nine provisional-licence steps and the fifteen steps after the pass have no composite.
3. **"Too young" is never tested (C2).** Every generated birth date is 2008-05-12, so the age wait is already over. The two `apply-age-cancelled` paths do not end on the delivered library; they pass only with shortened timers. The chart itself is right: a learner born in 2013 waits correctly.

Two smaller faults also reproduced:
- **Lapsed pass:** it stays recorded as `drivingResult: passed`, even when the run ends `cancelled`.
- **Past dates:** a driving test booked for 2020 is accepted.

## What the model could not express
- **Time:** calendar months and years, and working days that skip public holidays.
- **Parallel tracks:** keeping one track running when the other's process fails, or telling the learner which track stopped.
- **Cancelling:** a cancel with more than one end, so losing the right to learn mid-track ends `cancelled`, not `notEligible`. The cancel message also can't vary by step: a learner waiting to reach the minimum age is told that practice and theory will stop.

The last two gaps, which track stopped and the per-step message, are my additions; the writer did not declare them as such.

## Top three changes
All are in `formalize3/compiler/`:
1. **`completeness.ts`:** report a date or limit check that another route to the same step avoids. Add the matching rule to `writer/GUIDE.md`.
2. **`completeness.ts`:** report root steps that share a cell but have no phase, and a root with too many loose children.
3. **`simulate.ts`, with `short.ts`:** compare a wait's computed date with the run's start, so an age wait gets an example that really waits.
