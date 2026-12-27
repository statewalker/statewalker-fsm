I scored P5 on s8-onboarding **17 out of 24**, and C9 (the real-agent run) **passes**. `evaluation.md` and `evaluation.json` are in the work folder.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 2 | 1 | 1 | 2 | 3 | 3 | 2 | **17** | pass |

- **Reruns:** all 22 paths pass on both fresh copies, with the same ends, child counts and files.
- **C9:** `real-completed` passes with correct dates. It skips the second agent state, `PlanRetry`, so I also ran a path through that one with the real agent; it passes too.
- **Extra probes:** a missing field, a missing contract and a passed deadline all behave correctly. No generated path covers any of them.

## Three findings that matter most
1. **Send-back notes never reach the person.** The manager doesn't see what is missing from the request, and People Ops don't see the manager's comments on the email. IT doesn't see its retry date. The compiler's guide says a reopened form shows the reason, but the engine doesn't show it.
2. **The model has no "cancel at any point" and no real wait.** A withdrawn offer can't be reported while the teams prepare. The email date, day one, the end of the week and the next working day are only text in forms.
3. **The generated paths prove less than they appear to.**
   - The missing-field route was dropped as "not realizable".
   - Both escalation paths use a declined form, never the deadline.
   - The new-date path expects the old email date after the start date moves.
   - No path checks that the desk number reaches the welcome email.

## What the model could not express
- **Declared departures:**
  - a wait with nobody to answer
  - cancelling at any moment
  - a form addressed to one named person
  - telling the manager the email went as it stands, as its own step
- **Wrong departure:** `RESULT.md` says IT is told its retry date in the reopened form. It is not.

## Faults between the root and the child process
- **Withdrawn offer:** the child's contract excludes it, and the root is only waiting at that point, so neither handles it.
- **Failed retry date:** if `PlanRetry` fails its check three times, the whole onboarding fails instead of IT counting as unconfirmed.
- **Moved start date:** an unconfirmed IT team starts again from the original laptop choice, even if the laptop was already ordered. This is a declared assumption.
- **Untested parameters:** no path checks any parameter where the child uses it. The parameters, both ends and the shared file are wired correctly.

## Three changes that would have raised the score
All are under `alternatives/D-compiler/`:
1. **`compiler/chart.ts`** (and correct `writer/GUIDE.md`): show the send-back reason on the reopened form. This raises C4.
2. **`model.schema.json` and `compiler/chart.ts`**: add cancel at any point and real waits. This raises C3 and C4, and makes the missing withdrawal path possible for C2.
3. **`compiler/artifacts.ts`**: generate paths with a blank field and an expired child deadline. The blank field is C2's other missing path.

`supervisor/compare.sh` in that folder shows as modified in git, with a timestamp from during my session. I didn't touch it; I wrote only the two evaluation files.
