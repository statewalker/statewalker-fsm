# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 17:10:16 | read the source, the skill, its reference files, the example | `cat` | one process, tables only |
| 17:13:04 | first chart | `$FSM validate --strict` | only the missing prompts and stand-ins (P6, A3, E1) |
| 17:13:21 | prompts, stand-ins, smoke parameters | `check.sh --static --witness` | ok, 1 warning (GAP in `Resolve`) |
| 17:13:44 | `Resolve` always closes; `processes/cases.json` added | `check.sh --static` | ok, 0 warnings |
| 17:13:44 | 7 trial paths, in a copy | `check.sh .scratch/trial` | 2 PASS, 5 FAIL: `Decide`'s message mixed a number and an integer |
| 17:13:53 | generated paths, in a copy | `check.sh --static --paths` | 0 generated, the same error |
| 17:14 | `int(...)` around the constant | `check.sh .scratch/trial` | 5 PASS, 2 FAIL: the send-back reason was not shown on the forms |
| 17:14 | generated paths again | `check.sh --static --paths` | every path lacked `alert` and waited 30 s; stopped |
| 17:16:46 | reasons shown in `Decide` and `Mitigate`; the trial paths copied beside the generated ones | static, trial, `--paths` in parallel | ok; 7 PASS; 10 PASS |
| 17:17:38 | MAPPING.md, a blank-notes step, a copy with a 1 s page window | mapping, static, trial, `--paths`, expiry in parallel | ok; ok; 7 PASS; 10 PASS; 1 PASS |

- FRICTION: the static check printed `ok` for a form message that fails at run time (`constants.x - size(...)`: "no such overload: dyn<double> - int"). Only the run found it. Wrapped the constant in `int()`.
- FRICTION: `docs/authoring.md` says a form reopened after a send-back gets the reason appended; for an events table the engine does so only on its own `reask`. Wrote `${state.reason}` in the two messages.
- FRICTION: `--paths` does not fill a required parameter that no rule reads, and each such path then waits its whole limit. Gave it path files holding `params`.
- FRICTION: the skill gives no table form for "answered within a window" (waits.md has a clock trigger, which is code). Used the form's `deadline` and `forms.page.status == "expired"`.
- FRICTION: the working directory moved to the skill's `example/` after a `cd`; ran from there and wrote here by absolute path.

Totals: validate by hand 1; check runs 16; wall time 17:10:16 to 17:18:08.

## Turn 2: review, round 1

| time | what | command | result |
| --- | --- | --- | --- |
| 17:19:37 | read finding C2; looked for a table form of a window given as a parameter | the engine's `timers.ts`, `requests.ts`, the skill's `cases.mjs` | none: `deadline` is a literal, computing an `at` time from the clock is `IMPURE` |
| 17:20 | `checks/page-timeout/` and a `PageBackup` expiry case | `run.sh`, `check.sh --static` | static ok; 1 PASS, 1 FAIL: the answer named the form by a wrong address |
| 17:20:21 | address corrected (`root/PageBackup/1/page`) | `run.sh` | 2 PASS |
| 17:20:36 | RESULT.md, MAPPING.md | `check.sh --static`, `--mapping` | ok, 0 warnings; ok |

- FRICTION: waits.md asks for a parameter and a clock trigger when tests must shorten a wait; with tables only there is no equivalent, so a wait cannot be shortened by a path. Ran it in a copy instead.
- FRICTION: the skill does not say how a path answers the second of two forms sharing an ask id while the first stays unanswered: `<instance>/<State>/<visit>/<ask id>` works.

Totals, both turns: validate by hand 1; check runs 21; this turn from 17:19:37 to 17:20:36.
