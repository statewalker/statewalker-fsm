# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 21:04:05 | start: read the skill, references, tables docs, source | cat | read |
| 21:08:10 | charts and manifests written | node .scratch/build.mjs | 2 processes |
| 21:08:46 | validate 1 by hand | validate --strict | only P6/A3/E1 for files not written yet, D1 standards, D2 spec.md |
| 21:09:29 | prompts, fixtures (2 repos, fake gh, setup.sh) written; setup, tests, gh tried by hand | bash setup.sh; node --test; gh issue view | builds, tests pass, gh answers 45, refuses no -R |
| 21:09:36 | static check 1 | check.sh --static | 2 errors (SET FAILS notice reading repo, GAP Aggregate), 1 warning (D2 spec.md) |
| 21:10:01 | notice without repo; Aggregate rule "true"; spec.md declared by IdentifySpec's outputs only | check.sh --static (2, 3) | static: ok |

FRICTION: D2 said only IdentifySpec uses spec.md while Reviews reads it (an optional file input read in a `spawn` parameter): the scope analysis counts neither. The root's cell was dropped; IdentifySpec's `outputs` declares the file and Reviews' `inputs` reads it.

| time | what | command | result |
| --- | --- | --- | --- |
| 21:10:11 | trial paths written; run scripted in a copy | check.sh .home/_trial (CHECK_LAYERS=0) | 4 PASS: issue-spec, no-spec, repo-missing, real-asked-spec (dry run) |
| 21:10:44 | processes/cases.json: 13 cases; the first form (params, outputs, wait) was wrong | check.sh --static (4, 5) | 13 CASE FAILS on the format, then ok |

FRICTION: testing.md shows a case only for a form: for an agent state the outputs and the parameters go under `vars` and a send-back is `revise` (read in scripts/cases.mjs).

| time | what | command | result |
| --- | --- | --- | --- |
| 21:11 (between the logged times; not stamped) | MAPPING.md; root outcome narrowed to the ends it holds at | check.sh --mapping (1, 2), --static (6) | ok |
| 21:11 (between the logged times; not stamped) | a case relied on trackerDoc being absent, filled from a path's parameters: made explicit | layers on the copy, --static --paths (7), --static (8) | ok; 4 trial paths and 6 generated paths pass |
| 21:12:23 | RESULT.md written | cli.mjs sequence | done |

Totals: validate by hand 1; check runs 9 static, 2 mapping, 3 on the trial copy; wall time 21:04 to 21:12.

FRICTION: a hand case leaving a parameter out takes it from the first path's parameters (cases.mjs), so it passes with no `paths/` and fails with them: a case must set every parameter its rule reads.
FRICTION: SKILL.md step 5 and testing.md still speak of `paths/`; `check.sh` runs only `paths/`, so trial paths kept in `.scratch/paths` were run from a copy of the work folder in `.home/`.
