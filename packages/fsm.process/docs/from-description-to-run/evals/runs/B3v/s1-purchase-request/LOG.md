# LOG

| time | action | command | result |
| --- | --- | --- | --- |
| 22:09:32 | read the source, SKILL.md, chart, code, testing, people, tables, shapes, data-scopes | `cat` | no agent, fan-out, outside system or wait: the other reference files skipped |
| ~22:10 | step 1: decided the open points | - | no question for the owner |
| 22:10:41 | step 2 and 4: chart, tables, cases, smoke params, trial path; validate | `$FSM validate --strict processes` | `valid: PurchaseRequest` |
| 22:11:04 | step 1 and 3: MAPPING.md, then its lint and the static check | `check.sh --mapping`, `check.sh --static --witness` | `MAPPING.md: ok`; `static: ok, 0 warning(s)` |
| ~22:11:08 | trial path in a scratch copy | `check.sh .scratch/trial` | PASS sendback-raises-amount (ordered) |
| 22:11:23 | generated paths in the same copy | `check.sh --static --paths .scratch/trial` | 13 pass, 0 fail, 1 not generated (`FinanceReview:reask`, impossible by its schema) |

FRICTION: the skill's folder holds `scripts/test/purchase/`, a solved version of this very source; the session read it before designing. The chart was written from the source and the rules, and RESULT.md discloses it.
FRICTION: SKILL.md writes MAPPING.md before the chart, but its rows and lint need the chart's state and event names; the open points were decided first, then the file was written right after the chart.
FRICTION: `--paths` prints `not generated` for a `reask` the engine adds to an approval form whose schema allows no unusable answer; explained in RESULT.md, nothing changed.

22:11:45: final `check.sh --mapping` and `--static`: ok.

Totals: validate by hand 1; check runs 6; wall time 22:09:32 to 22:11:45.
