The session scores **22 / 24**. C9 does not apply, because the process has no agent states.

```json
{ "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3, "total": 22, "C9": "n/a" }
```

**Reruns**
- **Shortened timers:** all 45 paths pass on both copies, using the compiler's own shortened-timer library. Ends, child counts and final files are the same in both.
- **As shipped:** 15 paths pass and 30 do not end, the same on both copies. Those 30 stop at real timers set for 2030, which `RESULT.md` discloses. I used a 15 s limit per path for this pass.

**Lost points**
- **C2:** no path submits a request with a required field missing. The path meant to cover it returns a complete request.
- **C4:** the "next working day" retry is a form IT answers, not a timer.

## The three findings that matter most
1. **The missing-field path was generated, then dropped.** `RESULT.md` calls `request-requested-sets-2` "not realizable" because the check asked again. The process itself handles the case; my own test of it passed.
2. **Impossible dates are accepted.** A start date of `2030-02-31` runs to `complete` and is printed in the welcome email.
3. **Some path checks tell nothing.** In 31 of 45 paths, Payroll steps are pinned to zero on the IT child, where they can never run. That is why `complete` is reported `AMBIGUOUS`. No path checks the desk number in `welcome.md`.

## What the model could not express
- A wait until the next working day that also stops at the deadline (declared as a departure).
- A form addressed to one named person, such as the buddy, rather than a role (declared).
- Offering the withdrawal again during the team step after it was turned down (declared).
- Shortening the waits by parameter, which the expectations ask for (not declared).

## Top three changes
All paths are under `formalize3/`.

| Change | File | Effect |
| --- | --- | --- |
| When a sampled answer is refused, try the step's other answers before dropping the path | `compiler/routes.ts` (with `compiler/simulate.ts`) | would lift C2 |
| Add a working-day wait limited by a deadline | `model.schema.json` (with `compiler/chart.ts` and `writer/GUIDE.md`) | would lift C4 |
| Check that a date really exists | `compiler/chart.ts` | no score change; fixes the only wrong output I found |

The compiler has changed since this run. Recompiling the model with the current version still gives no missing-field path and no desk-number check.

`LOG.md` has no `FRICTION:` lines and its writer notes are empty, so I could not quote any session friction.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository, and made no commits.
