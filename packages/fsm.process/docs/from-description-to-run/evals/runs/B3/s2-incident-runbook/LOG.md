# Log

| time | what | command | result |
| --- | --- | --- | --- |
| 20:44:16 | read the skill, its reference files, the source, the Proposal example, authoring.md, data-scopes.md | cat | done |
| 20:48:09 | step 1-2: decided the chart; writing MAPPING.md and the chart | Write | one process, two composites, no children, no question for the owner |
| 20:48:09 | first validate, before the prompts | `$FSM validate` | 6 errors, all for prompts and stand-ins not written yet |
| 20:48:20 | prompts, stand-ins, smoke params; static check with generated paths | `check.sh --static --paths` | static ok, but 33 paths not generated: `Decide`'s message subtracted an int from a double and failed on entry |
| 20:48:55 | `int(...)` around the constant | `check.sh --static --paths` | 15 generated, 15 pass, 6 not generated |
| 20:49:35 | six trial paths, the real path's dry run, the deadline at 2 s, each in a scratch copy | `check.sh` x3 | all PASS |
| 20:50:10 | MAPPING.md; roles of `Escalate` removed (the manager is out of the run) | `check.sh --mapping`, `--static --witness`, `$FSM scopes`, `$FSM sequence` | ok, 0 warnings |
| 20:50:39 | cases.json (7 cases); everything again | `check.sh --static`, trial paths, generated paths | static ok; 6 of 6 and 15 of 15 PASS |
| 20:51:04 | RESULT.md | Write | done |

FRICTION: `--static` alone printed `static: ok` while `Decide`'s form message failed on entry (`dyn<double> - int`: a number in `constants` is a double). Only `--paths` showed it, so I ran `--paths` too and removed its files from the work folder.
FRICTION: waits.md wants the reply window as a parameter read by a clock trigger. With tables only, a form's `deadline` takes a fixed duration, and computing a due time from `state.enteredAt` is reported `IMPURE`. I kept the literal `15m` and ran the timer in a scratch copy with `2s`.
FRICTION: people.md has a later step name `answeredBy`; a table's `forms.<id>` does not expose it. The variable `engineer` holds the role instead.
FRICTION: agents.md sends a failed check "to the source's end for that failure, else out to the root" while the source lists exactly three ends. I followed the skill (`checkFailed`, `failed`) and noted it in RESULT.md.

Totals: validate by hand 1; check runs 6 static, 2 mapping, 4 scripted; wall time from 20:44:16 to 20:51:04.

## Turn 2: the review's three findings

| time | what | command | result |
| --- | --- | --- | --- |
| 20:53:11 | read the check's summary and how the engine treats a missing required output | `agents.ts` | findings 1 and 2 hold: a missing required output fails the call |
| 20:53:40 | optional outputs with guarded rules; composites `Paging` and `Postmortem`; two trial paths for forgotten outputs | `$FSM validate --strict` | D5 warning on the `Postmortem` composite |
| 20:54:05 | postmortem states back at the root; MAPPING.md updated | `$FSM validate --strict` | valid, no warning |
| 20:54:35 | everything again, in scratch copies | `check.sh --static`, `--mapping`, trial paths, dry run, generated paths | static ok, 0 warnings; 8 of 8, 1 of 1 and 15 of 15 PASS |
| 20:55:01 | the deadline at 2 s again; RESULT.md | `check.sh` on a scratch copy | 2 of 2 PASS |

FRICTION: tables.md shows an agent's file and variables as plain required outputs beside `rounds`, but the engine fails a call that leaves one out, so `rounds` never sees it. The static check does not report it; the reviewer did.

Totals over both turns: validate by hand 3; check runs 8 static, 3 mapping, 7 scripted; turn 2 from 20:53:11 to 20:55:01.
