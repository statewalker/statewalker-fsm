The f0 purchase-request library scores **23/24**. The only point lost is on C5. All 10 generated paths passed on both fresh copies, and so did four extra paths I wrote.

```json
{ "scenario": "s1-purchase-request", "iteration": "f0",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "n/a (no agent states)" }
```

- **C2:** all five minimum paths and the robustness path are covered. `edit-edited` covers both send-back expectations, because no path sends the request back only once.
- **C8:** the log shows 2 compiles, 1 check, no fix round, 79 s of machine time and $0.494. The writer's own `--check` runs are not logged, so I did not count them.

## Findings that matter most
1. **Two outcomes can't be checked (C5).** ManagerReview's outcome names a "verdict" and FinanceReview's a "decision", but no cell stores either. Neither exists when the person declines the form, and no check reported it.
2. **Two pairs of paths have identical checks.** `manager-review-rejected` and `finance-review-rejected` each have a `-2` twin that declines instead of rejecting. Nothing in the checks tells them apart, and `check.sh` prints no `AMBIGUOUS` line because it skips paths with the same trace.
3. **The one departure is a limit of the model, not the engine.** The model says it can only address a role, so any manager can answer for any requester. The engine can address one person through `ctx.form`'s `to`.

## What the model could not express
Only "their manager", meaning the particular requester's own manager; it is declared as a departure. Nothing else the source asks for is missing.

## Top three changes to Formalize3
Only the first would have raised the score; the other two improve the checks and the fidelity.

| Change | Files in `formalize3/` |
| --- | --- |
| Report a form outcome that names an answer no cell holds, and say so in the guide | `compiler/completeness.ts`, `writer/GUIDE.md` |
| Make the reject and decline paths distinguishable | `compiler/artifacts.ts`, `compiler/simulate.ts` |
| Let a form address one person, taken from a cell or parameter | `model.schema.json`, `compiler/chart.ts` |

I wrote `evaluation.md` and `evaluation.json` into the work folder, with four smaller findings as well. I changed nothing else in the repository and made no commits. `git status` also lists three modified files that I did not touch: the skill's `check.sh`, `layers.test.sh` and `src/agents/port.ts`.
