# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 20:39:45 | read the source, the skill, its references for people and tables, the example, the table evaluator | | no agent, child, wait or outside system in the source |
| 20:41:25 | wrote `process.json`, `process.fsm.json`, `cases.json`, `smoke-params.json` | | |
| 20:41:25 | validated by hand | `$FSM validate --strict processes` | `valid: PurchaseRequest` |
| 20:41:51 | wrote `MAPPING.md` and two trial paths; mapping check | `check.sh --mapping <work>` | `MAPPING.md: ok` |
| 20:41:51 | static check | `check.sh --static <work>` | ok, 0 warnings |
| 20:41:52 | generated paths, in a copy | `check.sh --static --paths <copy>` | 11 pass, 1 not generated (`FinanceReview:reask`, impossible by its form) |
| 20:42:05 | all paths, in the copy | `check.sh <copy>` | 13 of 13 PASS |
| 20:42:20 | tried unguarded `defaults`, in a second copy | `check.sh <copy2> edited-above-threshold`; `check.sh --static <copy2>` | the run ends `failed`; static says ok (see FRICTION) |
| 20:42:32 | reworded the manager's form: it said "edited" even when nothing was changed | `check.sh --static <work>`; `check.sh <copy>` | ok, 0 warnings; 13 of 13 PASS |
| 20:43:07 | wrote `RESULT.md`, `LOG.md`; mapping check again | `check.sh --mapping <work>` | `MAPPING.md: ok` |

FRICTION: `reference/tables.md` gives `"defaults": { "item": "vars.item" }` as is. On a first visit, where the variable is not set yet, that expression fails and the engine fails the visit (`src/core/instance.ts`, `tableEntry`), while `check.sh --static` still prints ok. Used `has(vars.item) ? vars.item : ""`, and `has(vars.amount) ? dyn(vars.amount) : dyn(null)` for the number.

FRICTION: `reference/testing.md` says "`_params` sets start parameters" without saying it applies to a whole process and not to one case. Dropped it: the default threshold serves the cases.

FRICTION: the source's scenario folder also holds `expectations.md`, which looks like the answer key. Not opened.

Totals: validate by hand 1; check runs 9 (`--mapping` 2, `--static` 2 on the work folder; 5 on copies); wall time about 4 minutes.
