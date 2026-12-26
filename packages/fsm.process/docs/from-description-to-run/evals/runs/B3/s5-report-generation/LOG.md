# Log

| time | what | command | result |
| --- | --- | --- | --- |
| 20:57:38 | read the source, the skill, its references, the engine's docs and examples | `cat` | five steps, two ends; no question for the owner |
| 21:01 | wrote both charts (built by `.scratch/build.mjs`), prompts, stand-ins, two trial paths | `node .scratch/build.mjs` | written |
| 21:01:28 | validated by hand | `validate --strict` | 4 A2 warnings: agent states declaring what their rules set |
| 21:01:28 | static check | `check.sh --static` | 5 errors: three required outputs of `Brief`, a gap in the join, a `set` on an untyped list |
| 21:01:53 | fixed them, wrote `cases.json`; static check with generated paths | `check.sh --static --paths` | 6 hand cases badly keyed; 4 paths generated, 12 not |
| 21:03 | keyed the cases right, gave each stand-in row its `outputs`; three checks at once | `.scratch/check.sh` | 10 paths generated and passed; 1 error: `Review` reads `section.md` unguarded in a `set` |
| 21:03:47 | guarded it, `Fix` clears `fixes`, wrote MAPPING.md; the same three checks | `.scratch/check.sh` | mapping ok, static ok, 10 generated paths and the trial path pass |
| 21:04 | added the path `section-never-passes`; the three trial paths at once, the real one as a dry run | `.scratch/trial.sh` | 3 PASS; read `report.md` and a redone section's prompt |
| 21:05:08 | the full check again | `.scratch/check.sh` | static ok, 1 warning explained in RESULT.md; 10 generated and 2 trial paths pass |
| 21:07:46 | second turn: read the review's 3 findings, the check's summary, and how the engine checks an agent's outputs | `cat` | all three agreed |
| 21:08:41 | optional, guarded agent outputs; an `event` claim for `Draft` and `Fix`; the composite `Outlining`; the path `agents-forget-once` | `.scratch/check.sh`, `.scratch/trial.sh` | static ok, 0 warnings; 11 generated and 4 trial paths pass; mapping lacks `Outlining` |
| 21:09 | updated MAPPING.md; the full check again | `.scratch/check.sh`, `.scratch/trial.sh` | mapping ok, static ok, 11 generated and 4 trial paths pass |

FRICTION: tables.md and testing.md do not say that a case in `cases.json` gives an agent's outputs under `vars`; a key `outputs` is ignored in silence. Found by reading `cases.mjs`.

FRICTION: a stand-in row that only writes files (no `outputs` key) plays well, but the path generator skips it, so no path through `ReportSection` was generated. Each row now has `"outputs": {}`.

FRICTION: tables.md says each state declares what it writes, but an agent state that declares a variable its rules `set` gets the warning A2. Left undeclared, as A2 asks.

FRICTION: `check.sh --static --paths` writes `paths/` in the work folder, which this task keeps empty. Ran it in a copy under `.scratch/`.

FRICTION: an agent state whose only output is an optional file still fails when it leaves the file unchanged (the engine wants at least one output). testing.md advises `"required": false` for `UNCHANGED OUTPUT` without saying so. `Draft` and `Fix` return `event` as well.

Totals: 1 validate by hand, 28 check runs (14 in each turn), about 9 minutes in the first turn and 2 in the second.
