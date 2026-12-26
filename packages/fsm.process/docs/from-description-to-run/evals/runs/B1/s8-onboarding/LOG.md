# LOG

Written at the end of the turn from the session's commands; the times are those the commands printed.

| time | what | command | result |
| --- | --- | --- | --- |
| 16:39:02 | read the source, the skill, its references, the engine's docs and the layers' scripts | `cat` | the source is one page, 6 steps; no agent named |
| 16:39:49 | read the shell's smoke generator, to write its parameters | `cat bin/smoke.mjs` | it answers one covering route per child process |
| before 16:47 | probed dates in the expression language | `node .scratch/t.mjs` | `timestamp()` works but the rule layer refuses it: integer arithmetic instead |
| 16:47:28 | charts written; validate 1 | `$FSM validate --strict processes` | valid, no warning |
| after 16:47 | layers 1 | `check.sh --routes --cases --paths-needed` | routes ok; 12 rule findings |
| after 16:47 | validate 2, on a probe copy: a timer-only leaf without a table | `$FSM validate --strict .scratch/p1` | refused (P1) |
| 16:48:30 | rules fixed, `cases.json` written; validate 3, layers 2 | same | valid; 1 finding left (`DateWait/AwaitDate`) |
| after 16:48 | dates against a calendar walk | `node .scratch/dates.mjs` | 0 wrong |
| 16:49:08 | validate 4, layers 3, rehearsal 1 | `check.sh .scratch/rehearse` | `cases: ok`; 6 of 7 PASS, one path's own form id wrong |
| after 16:49 | smoke try 1 | `smoke.mjs .scratch/smoke` | the generator crashed on a date pattern cut in the middle |
| after 16:49 | pattern moved to the chart's constants; validate 5, layers 4, smoke try 2 | same | valid, ok; smoke NOT ENDED at `PrepareTeams` |
| 16:51:03 | rehearsal 2 on the final charts; sequence, scopes | `check.sh .scratch/rehearse` | 7 of 7 PASS |
| 16:51:41 | `MAPPING.md` lint; layers 5 and 6 | `check.sh --mapping`, `--routes --cases --paths-needed` | ok; ok; 33 `NEEDED`, expected |

| 16:56:12 | turn 2: the reviewer's finding (C4) and the check's summary read; `AwaitSendDay` and `AwaitDayOne` given their own timers; validate 6, layers 7, rehearsal 3, smoke generator try 3 | same commands | valid; ok; 7 of 7 PASS; the generator answers no form of the root any more |
| after 16:56 | `ComposeEmail` no longer reads its own file as an input; documents updated; validate 7, layers 8, rehearsal 4, mapping lint | same commands | valid; ok; 7 of 7 PASS; `MAPPING.md: ok`; the flow advice is gone |

FRICTION: a leaf that only waits for a timer cannot satisfy both tools: validate (P1) wants a table, and `--cases` calls any table that waits a `GAP`. Added a rule for `dueAt` 0 and disclosed it in RESULT.md.

FRICTION: `--cases` reports an `at` timer's own event as `NO CASE` ("no rule of the table sends it") unless it is called `timedOut`, while chart rule 4 says that `timedOut` carries no domain wording. Used `timedOut`, turned into `reached` in `DateWait`.

FRICTION: `--cases` refuses `timestamp(` in a rule as reading the clock, though converting a literal date is pure. Used calendar arithmetic, checked against a calendar walk.

FRICTION: the skill asks for one child process per kind of parallel work, but a table's `spawn` takes one process and a leaf one `spawn`. Used one process with an `owner` parameter.

FRICTION: a second form open beside the main one switches off the engine's re-ask (it waits until no form is open), so a leaf with a withdrawal form needs its own rule for an unusable answer. The skill does not say so. Added `noteMissing` to `ReviewEmail`.

FRICTION: the smoke generator finds no answers for a route that leaves a form state through its timer, the shape the skill itself gives for a wait that can be withdrawn; it then drops the answers of the whole route.

FRICTION: the smoke generator answers a single route per child process, so a fan-out whose items take different routes never finishes; it also crashes when 60 characters after a field's name end inside a string holding a number with a leading zero.

NOTE: the repository holds `expectations.md` beside the source and earlier runs of this scenario under `evals/runs/`. Neither was opened.

Totals, both turns: validate by hand 7; check runs 8 of the layers, 4 rehearsals and 2 smoke runs in copies, 3 mapping lints; wall time about 13 minutes for the first turn and about 2 minutes for the second.
