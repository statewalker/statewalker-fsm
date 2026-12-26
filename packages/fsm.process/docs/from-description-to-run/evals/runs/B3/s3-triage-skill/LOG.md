# LOG

Started 19:46:58.

| time | what | command | result |
| --- | --- | --- | --- |
| 19:46:58 | read the skill, its ten reference files, the source, the engine docs on tables, scopes and tiers | `cat` | the folder beside the source also holds `expectations.md` (it looks like the evaluation's answer key): not opened |
| 19:51:31 | step 1: map the source | write MAPPING.md | written before the chart |
| 19:53:39 | step 2: chart, from a generator script | `validate --strict` (1) | only missing prompts, one D1, one D5; both fixed (the listing states write `buckets` themselves; `Outcome` reads one cell less) |
| 19:54:35 | step 4: 13 prompts, the stand-in player | `validate --strict` (2) | `valid: Triage`, no warning |
| 19:55:50 | fakes: `gh`, the shop with a reproducible bug, two pull requests | `setup.sh` in a copy, `npm test` on `main` and on the PR branch, `gh` by hand | tests pass, the bug shows (1000 instead of 900), a write without `-R` is refused; `Apply`'s output `labels` renamed `itemLabels`: it had the name of the parameter `labels` |
| 19:57:02 | stand-ins, cases, trial paths | `check.sh --static` (1), `--mapping` (1) | 9 errors with one cause: `_params` in cases.json is keyed by the process name; mapping ok |
| 19:59:31 | checks split and run side by side, each in a copy | `check.sh --static` (2), `check.sh` on 13 trial paths (1) | 2 errors (an output required on a declined form), 29 warnings, 12 of 13 paths pass |
| 20:00:18 | fixed: those outputs; a second listing in one run would have failed (`prsInScope` unchanged); a stand-in text; `target` set when an item is named or picked; 3 paths added | `check.sh --static` (3), `check.sh` on 16 trial paths (2) | `static: ok`, 8 warnings; 16 of 16 pass |
| 20:00:20 | an earlier `--static --paths` on a library since changed | (its report was never read) | stopped |
| 20:00:33 | step 5: smoke, dry run of the real path | `check.sh --static --smoke` (4), `check.sh ... scripted real-grill-to-brief` (3) | smoke not generated (see FRICTION); the dry run fails on the fake's log and on a stand-in text, fixed |
| 20:01:24 | after the fix | `check.sh --static` (5), `--mapping` (2), dry run (4), the glossary check alone (5) | `static: ok`; the dry run fails only on what a real agent does to the fakes |
| 20:01:41 | the generated paths, in a copy | `check.sh --static --paths` (6) | 18 generated and passing, 47 not generated, one cause (RESULT.md); 278 s |
| 20:04:10 | why it is slow and what it refuses | the same in a copy of the scripts that prints each target's time (7), stopped once clear | about 6 s a target, all spent on a route no run can take |
| 20:05:32 | 9 trial paths added: declines, the comment sent back to each writer | `check.sh` on 25 paths (6), `--static` (8) | 25 pass, one ambiguous |
| 20:06:11 | that one pinned, a second grilling added | `check.sh` on 26 paths (7), dry run (8), `--static` (9), `--mapping` (3) | 26 of 26 pass, none ambiguous; `static: ok`; `MAPPING.md: ok` |

FRICTION: the working directory was switched from the work folder to `packages/fsm.process` during the turn; every file is written to the work folder by absolute path.

FRICTION: testing.md says "`_params` sets start parameters" without saying that they are keyed by the process name (`{ "_params": { "Triage": { … } } }`, as a comment in cases.mjs shows). Found by reading cases.mjs.

FRICTION: `check.sh --static --smoke` takes start parameters only from `paths/`, not from `fixtures/smoke-params.json`, so with no `paths/` it says "not generated (Triage/Setup: the simulated data takes unconfigured)". `--static --paths` does read the file.

FRICTION: `check.sh --static --paths` prints nothing until it ends and takes minutes here, on routes that need two decisions on one variable to disagree (`mode`): it tries the shortest route only and finds no other way to six of the nine ends. Trial paths written for them.

## Turn 2: review, round 1 (started 20:19:07)

| time | what | command | result |
| --- | --- | --- | --- |
| 20:19:07 | read the findings and the check's summary; confirm C6 in the engine's README and event-specific entries of composites in routes.mjs | `grep` | all three findings hold |
| 20:20:05 | the three fixes in the chart | `validate --strict` (3) | 2 warnings (D2: findings.md and verification.md belong to `Evaluation`) |
| 20:20:20 | declared there | `validate --strict` (4) | `valid: Triage` |
| 20:21:16 | prompts, stand-ins, mapping, 2 paths added and 6 changed, 2 ambiguous ones pinned | `check.sh --static` (10), `--mapping` (4), `check.sh` on 28 paths (9), dry run (10) | `static: ok`, 4 warnings (were 8); 28 of 28 pass, none ambiguous; the dry run fails only on the fake's log |
| 20:24:56 | the generated paths | `check.sh --static --paths` in three parts at once (a private copy of the scripts that takes every third target); a first, single run stopped | 25 generated, all pass; 48 not generated: 47 for the same reason as on turn 1, and `Pick:reask`; about 2 minutes instead of 5 to 10 |
| 20:25:30 | temporary copies removed, last check | `check.sh --static` (11), `--mapping` (5) | `static: ok`, 4 warnings; `MAPPING.md: ok` |

FRICTION: tables.md's own example keeps an agent's rule-checked file and variables required, while the engine fails a visit that leaves one unwritten before any rule or `rounds` applies; following the example gives finding C6. Done instead: `"required": false` and `has()` in the rule.

Totals: 4 validate runs by hand; 11 static check runs, 10 path runs, 5 mapping checks, and the `--paths` runs named above; wall time about 20 minutes on turn 1, 7 on turn 2.
