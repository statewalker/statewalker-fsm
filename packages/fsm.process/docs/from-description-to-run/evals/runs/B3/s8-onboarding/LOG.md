# LOG

| time | what | command | result |
| --- | --- | --- | --- |
| 21:14:53 | read the source, the skill, its references, the engine's table and timer code | | three processes drawn on paper; no question to the owner |
| 21:22:53 | wrote the three charts (from `.scratch/build.mjs`) | `validate --strict` (1) | 3 errors: the prompt still missing (2), X1 on `handover.json` |
| 21:23:30 | wrote the prompt, stand-ins, hand cases, smoke parameters | `check.sh --static` (1) | 16 errors: gaps on the timed waits and the date states, shared reads |
| 21:25:10 | dates published as shared data, joins reworded, imports declared | `check.sh --static` (2) | 1 error: a declined withdrawal form with no children |
| 21:25:30 | join on `children.all` alone; first trial paths | `check.sh --static` (3), 2 paths | static ok; 1 pass, 1 fail (a form id in my path) |
| 21:26:03 | all 15 trial paths | `check.sh` in a copy | 9 pass, 6 fail (the same form ids) |
| 21:26:40 | form ids fixed; paths split in 3 copies run at once | `.scratch/try.sh`, `validate --strict` (2) | 15 pass; valid |
| 21:27:40 | MAPPING.md, the real-agent path | `check.sh --mapping`, `--static` (4), `--static --paths` in a copy | ok; ok; 1 path generated, 21 not |
| 21:28:21 | 4 more trial paths (re-asks, declines), the real path's dry run | `.scratch/try.sh`, `--static` on a copy with paths and traces | 19 pass; dry run passes; static ok |
| 21:29:00 | RESULT.md | `check.sh --mapping`, `--static` (5) | ok; ok, 2 warnings explained |

FRICTION: a timed wait on a table leaf (`at`) cannot pass the static check as `waits.md` describes it: its event gets `NO CASE` unless a rule sends it, and the waiting itself is reported as `GAP`. I gave each wait a guard rule on the shared file holding its date.
FRICTION: dates cannot be computed in a rule (`timestamp(` is reported `IMPURE` even on a stored date), and CEL has no `string(timestamp)`. I compute them in a `write` and read the result back.
FRICTION: `tables.md` does not say that a table leaf's `spawn` takes one process only; "one child process per kind" (`children.md`) needs handler code. I used one process with a router.
FRICTION: `shapes.md`'s withdraw form on every waiting leaf blocks a table's re-ask, which waits until no form of the leaf is open. I put one withdrawal form beside the child that holds the whole phase.
FRICTION: `testing.md` does not say that a `forms` check on a child's form needs its instance (`root.1/review`).
FRICTION: a search of the package's docs listed an earlier formalization of this same source (`docs/from-description-to-run/evals/runs/B1/s8-onboarding`). I did not open it, so that this library comes from the source alone. The search output did show me three lines of an evaluation of another source (s2) and that the earlier run has a process named `DateWait`.

Totals: 2 validate runs by hand; 5 static runs here, 2 on copies; 2 mapping lints by hand; 4 rounds of trial paths, the last with 19 paths; wall time from 21:14:53 to 21:29:00.

## Second turn: review, round 1

| time | what | command | result |
| --- | --- | --- | --- |
| 21:31:14 | read the three findings and the check's summary | | all three accepted; one ambiguous path in the check's advice |
| 21:32 | offer watch as a child, optional agent outputs, `FirstWeek` composite, two new paths | `check.sh --static` (1) | 2 errors: an unguarded file read in `ReviewWelcome`, a mis-keyed hand case |
| 21:33 | both fixed, MAPPING.md updated | `--static` (2), `--mapping`, trial paths in 3 copies at once | static ok; mapping ok; 19 pass, 2 fail: the old withdrawal form was still in `Preboard` beside the new watch |
| 21:34 | the old form removed | `--static` (3), `--mapping`, trial paths in 4 copies, the dry run | ok; ok; 21 pass; dry run passes |
| 21:35:06 | RESULT.md; all paths in one folder, to see ambiguous ones | `--static` (4), `--mapping`, `check.sh` on a copy | ok; ok; 21 pass, 3 ambiguous |
| 21:35:58 | visit counts added to those three paths | `check.sh` on the copy, the dry run | 21 pass, none ambiguous; dry run passes |
| 21:38:20 | what the generator makes of the new charts | `--static --paths` on two copies | without the trial paths: 0 generated, 23 not; with them: stopped at 110 s, no result |

FRICTION: paths split over several folders cannot be compared with each other, so `AMBIGUOUS` only shows when all run in one folder.
FRICTION: once `paths/` holds the shell's paths, `--static` takes 13 to 28 s instead of half a second: they become samples for its rule search.

Totals of the second turn: 0 validate runs by hand; 4 static runs here, 2 with path generation on copies; 3 mapping lints; 4 rounds of trial paths; wall time from 21:31:14 to 21:38:20. The helper `.scratch/try.sh` named above is removed.
