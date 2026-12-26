# LOG: F2i1, s6-to-tickets-skill

Written at 17:58 from the session's own `date` calls and command outputs, not entry by entry while working; a time is the `date` read at the end of a batch of actions, so entries of one batch share it. `static` is `check.sh --static`, `$K` is `contract.mjs`.

| time | step | what | command | result |
| --- | --- | --- | --- | --- |
| 17:37:16 | start | read the F2 skill, the source, the base references (chart, tables, testing, agents, people, children, outside, shapes), the examples | Read, `cat` | – |
| 17:37:39 | rough | read `table` functions and `data-scopes.md` | `sed`, `cat` | – |
| 17:39:35 | rough | root of 8 parts (7 stubs, 1 spawn leaf) and the stub child `TicketFile` | `static` (01) | 3 errors: 2 D2, 1 X1 |
| 17:40:20 | rough | files read by a rule-less stub made required, export pattern `*-*.md` | `static` (02) | ok, 9 warnings (stub declines) |
| 17:40:20 | contracts | 5 questions to the owner | `ask-owner.sh questions-1.md` | 5 answers (4 facts, 1 assumption) |
| ~17:41 | contracts | outcomes `cancelled`, `failed`, `publishingStopped` from the answers | `static` (03), `$K show`, `scopes --flows`, `sequence` | ok; the three agree |
| ~17:42 | contracts | `Slice` also writes `feedback`; freeze | `static` (04), `$K freeze` | ok; 11 parts frozen |
| 17:43:33 | refine level 1 | wrote the refined parts, 4 prompts, stand-ins | Write | – |
| ~17:44 | refine level 1 | `Configure`, `Gather` spliced | `$K splice`, `$K diff`, `static` (05) | diff: 2 changes; static: 6 errors P3 (prompts and stand-ins of parts not yet refined) |
| 17:44:16 | restart 1 (level 1) | every stub declares the parameters it reads and the output its rule checks; re-freeze | `$K diff`, `$K freeze` | 6 changes accepted; `$K show` then warns D5 on `Gather` |
| ~17:45 | restart 2 (level 1) | parameters read by `params.*` alone no longer declared as inputs; re-freeze | `$K diff`, `$K freeze` | 5 changes accepted |
| 17:45:42 | refine level 1 | `Understand` → group `CheckExplored`, `ExploreCode`; `Slice` → group `Draft`, `CheckBreakdown`, `DecideFaulty`; `Quiz`, `ChooseTracker`, `PublishIssues`, `WriteTicket` | `$K splice`, `$K diff` twice, `static` (06) | unchanged, STUBS none; static: 1 error (claim `stopped` is not the event `halted`) |
| 17:46:33 | restart 3 (level 2) | `Gather/FetchReference` + outcome `incomplete`; claim renamed; a case for `CheckBreakdown` in `cases.json` | `$K diff`, `$K freeze`, `static` (07) | 1 change accepted; static ok, 6 warnings |
| 17:48:21 | converge | MAPPING, CONTRACTS, the fake tracker, `real-issues` | `--mapping` (08), `static --paths` (09) | mapping ok; 1 path generated, 34 targets not |
| 17:49:42 | converge | 6 hand paths | `static --paths` (10) | 2 generated, both NOT ENDED (`context` missing) |
| 17:55:35 | converge | hand paths run | `check.sh … scripted` (11) | 5 PASS; `happy-issues` NOT ENDED: `context` missing, 300 s waited |
| 17:56:01 | converge | `context` given, declines as `==`, self-blocking refused by `Draft`, stand-ins with literal labels | `$K diff`, `static --paths` (12) | unchanged; 4 generated, 4 PASS |
| 17:56:34 | converge | `explored` pinned in `happy-issues` | `static --paths` (13) | 9 generated, 8 PASS, `gen-failed-4` FAIL |
| 17:56:59 | converge | hand paths again | `check.sh … scripted` (14) | 6 PASS |
| ~17:57 | converge | a sound `Draft` stand-in first | `static --paths` (15) | 9 generated, 8 PASS, now `gen-failed-3` FAIL |
| 17:57:43 | converge | dry run of the real path | `check.sh … scripted real-issues` (16) | FAIL only on what the real agent writes (3 files) |
| ~17:58 | converge | the real agent, detached | `check.sh … claude real-issues` (17) | see below |
| ~17:58 | converge | final reading | `$K diff`, `--mapping` (18), `sequence`, `scopes --flows` | unchanged, STUBS none; mapping ok |
| 17:59:46 | converge | read the real run's log, tickets and tracker | `cat`, `grep` | (17) PASS real-issues (`published`), 5 agent calls |
| 17:59:46 | end | `RESULT.md` and this log completed | – | – |

## Friction

- FRICTION: **generated paths, several parameters at once.** `--paths` takes every parameter of the first hand path (by file name) as fixed and varies the others one at a time. A process whose first decision needs several set together (tracker, its document, the label) generates nothing from its defaults, and each reason printed is the first candidate's (`CheckReference … takes notGiven`), not what blocks. Neither the skill nor testing.md says it; I read `smoke.mjs`. Did: a hand path sorted first, giving just those parameters.
- FRICTION: **generated paths, attempt numbers.** When a step is solved by its second or later candidate, the walker restores its visit counter and writes later rows of that state one `attempt` too low, so the run takes another route. The FAIL moved from `gen-failed-4` to `gen-failed-3` when I reordered two stand-ins, which fits. I could not fix it (the skills are read-only): `gen-failed-3` stays FAIL, its branch `CheckBreakdown:faulty` is taken by the hand path `stuck-breakdown`.
- FRICTION: **a parameter's read depends on the siblings.** `$K` lists a start parameter as read only when two or more states declare it as an input, so refining one part changed the contract of others. stub.md does not say to declare parameters or the outputs a rule tests: this cost restarts 1 and 2. Did: only agents declare parameters, table leaves read `params.*`.
- FRICTION: **optional file inputs are not reads.** An input file with `"required": false` is ignored by the analysis (a variable is not), so D2 fires on a correct chart. Did: both files are always written.
- FRICTION: **a group's inner cell counts as crossing it.** For a group, `$K` treats a cell shared by two members as read and written from outside. Did: the faults travel in the event's reason, not in a file.
- FRICTION: **prompts before their part.** "static ok after each part" fails (P3) when prompts and stand-ins of later parts are already written; the skill does not say to write them with their part. Did: finished the level, checked `$K diff` per part and `static` at its end.
- FRICTION: **`failed` on a stub.** stub.md calls new outcomes contract changes but does not say an engine event can be routed from a stub; it can (static stays ok), which saved a restart.
- FRICTION: **splicing a group.** `splice` replaces one state by one of the same key, so a part refined into a group needs hand edits of the root chart. Did: renamed the stub's key first, spliced the main member, inserted the others.
- FRICTION: **declines.** The path generator recognises a decline rule written `status == "declined"` only, not `status in ["declined", "expired"]`, the form its own examples use.
- FRICTION: **slow failure.** A path refused for a missing start parameter is not detected by check.sh: it waits the whole limit (300 s).
- FRICTION: my own: `LOG.md` was written late (see the top).

## Totals

- validate attempts: 16, all inside `check.sh` (12 `--static`, 4 path runs), 3 with errors reported by the static check (01 and 05 in validate, 06 in the rules)
- check.sh attempts: 18 (12 `--static`, 2 `--mapping`, 4 path runs)
- contract diffs: 8 (`$K diff`), 4 of them with changes
- restarts: 3 (two at level 1, one at level 2)
- sub-agents: 0
- wall time: 17:37:16 to about 18:00, 23 minutes
