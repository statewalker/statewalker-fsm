# Log

Times are read with `date` around each group of commands.

| time | what | command | result |
| --- | --- | --- | --- |
| 16:55:08 | read the source and the skill (chart, code, testing, people, tables, shapes, data-scopes) | `cat` | no agents, children, outside systems or waits |
| 16:55:41 | read the examples and the engine's form texts and defaults | `grep`, `sed` | how a re-ask shows its reason |
| 16:56:44 | wrote the chart, cases, smoke parameters and three trial paths; validated | `validate --strict` | `valid: PurchaseRequest` |
| 16:57:02 | wrote MAPPING.md; mapping lint; static check | `check.sh --mapping`, `check.sh --static --witness` | `MAPPING.md: ok`; `static: ok`, 0 warnings |
| 16:57:05 | trial paths, in a scratch copy | `check.sh` | 3 PASS |
| 16:57:15 | generated paths, in the same copy | `check.sh --static --paths` | 9 PASS, 1 not generated (a re-ask finance's form cannot take) |
| 16:57:37 | wrote RESULT.md; static check, mapping lint, one smoke run in the copy | `check.sh --static`, `--mapping`, `--static --smoke` | `static: ok`; `MAPPING.md: ok`; smoke PASS (`ordered`) |
| 16:57:46 | wrote this log, removed the scratch copy | | |

FRICTION: tables.md does not say what a form's `defaults` do when the variable is absent on a first visit. Used `has(vars.x) ? dyn(vars.x) : dyn(null)`, after reading in the engine that a null default is dropped.

FRICTION: tables.md does not say that a re-asked form has the rule's `message` appended by itself; found in `packages/fsm.process/docs/authoring.md`. Relied on it, and the trial path `sendback-finance` checks it.

FRICTION: tables.md says "Set only what something later reads", while people.md asks for a `status` naming a decline's cause, which no state reads. Followed people.md: `status` is an output of the root.

**Totals**: validate by hand 1; check runs 7 (on this folder: 2 static, 2 mapping; on the scratch copy: 1 of the paths, 1 static with generated paths, 1 static with smoke); wall time about 3 minutes.
