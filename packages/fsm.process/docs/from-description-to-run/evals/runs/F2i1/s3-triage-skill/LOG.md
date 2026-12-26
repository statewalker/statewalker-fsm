# LOG: F2i1, s3-triage-skill

Written up in blocks from the `date` calls of the session, not one entry at a time: times marked `~` lie between two of those calls.

| time | step | what | command | result |
| --- | --- | --- | --- | --- |
| 17:00:19 | rough | start; read SKILL.md, the source, stub.md, contracts.md, the base references, the scripts, the Proposal and Newsletter examples | Read, `cat` | – |
| ~17:03 | rough | root of 9 stubs (`Setup`, `Understand`, `Show`, `Look`, `Assess`, `Verify`, `Settle`, `Grill`, `Apply`) | `check.sh --static` (logs/01) | 2 errors: D2 on `grilling.md`, `verification.md` |
| 17:03:47 | contracts | five questions to the owner, asked after the rough chart | `ask-owner.sh` | all answered (`questions.json`) |
| 17:04:04 | contracts | owner's answers put in: + `why` written by `Understand`, + `fleshOut` from `Assess` and `Verify` to `Settle`; `Settle`'s stub reads the optional files | `check.sh --static` (logs/02), `$K show`, `scopes --flows`, `sequence` | static: ok, 9 warnings; the three agree with the source |
| 17:05:32 | contracts | + `note` written by `Apply`; routes for `failed` and `checkFailed` | `check.sh --static` (logs/03) | 1 error: `checkFailed` END UNREACHED |
| 17:05:41 | contracts | `checkFailed` left out for now; froze | `check.sh --static` (logs/04), `$K freeze` | static: ok, 10 warnings; froze 10 parts |
| ~17:07 | refine level 1 | `Setup`, `Verify`, `Settle` made real; the six others split into 20 inner stubs | `$K diff`, `check.sh --static` (logs/05) | 6 changes; 12 errors (M2 on `revise`, M6 on `checkFailed`, E1 on `labels`) |
| ~17:08 | refine level 1 | `revise` routes left for later, root wildcard for `checkFailed`, `labels` as a plain map, groups added to contracts.json | `$K diff`, `check.sh --static` (logs/06) | 12 changes; 9 errors: `Setup:configured` has no case |
| ~17:08 | refine level 1 | `labels` typed again, read through `vars` | `check.sh --static` (logs/07) | the same 9 errors |
| ~17:09 | refine level 1 | `labels` with `required` roles, a hand case for `Setup` | `check.sh --static` (logs/08) | static: ok, 21 warnings |
| ~17:09 | restart 1 (level 1) | contracts revised at `Triage` (CONTRACTS.md, round 1) | `$K freeze` | froze 30 parts |
| 17:12:19 | refine level 2 | the 20 inner stubs made real: 8 more agents with prompts and stand-in rows, 8 forms, 4 decisions (`Setup`, `Verify`, `Settle` were real) | `$K diff`, `check.sh --static` (logs/09) | 9 changes, STUBS none; 4 errors (A2 on `override`, `checkFailed` in `Show`) |
| ~17:12 | refine level 2 | both fixed | `check.sh --static` (logs/10), `$K diff` | 1 error (`Survey:waiting` no case), 26 warnings; 10 changes |
| 17:13:48 | refine level 2 | rules of `Survey`, `Draft`, `Post` reworded so that the generator can solve them; schemas aligned | `check.sh --static` (logs/11) | static: ok, 20 warnings |
| ~17:14 | restart 2 (level 1) | contracts revised at `Triage` and `Show` (round 2) | `$K diff`, `$K freeze` | 11 changes, STUBS none; froze 30 parts |
| ~17:14 | converge | fixtures, `paths/real-bug.json`, cases; paths generated | `check.sh --static --paths` (logs/12) | over 120 s, moved to the background |
| 17:17:40 | converge | MAPPING.md and CONTRACTS.md written | `check.sh --mapping` | MAPPING.md: ok |
| 17:17:54 | converge | dry run | `check.sh <work> scripted real-bug` (logs/13) | LAYERS FAILED: 5 NO CASE |
| 17:18:11 | converge | hand cases for `Survey`, `Pick`, `Roles`, `Resolve`, `Weigh` | the same (logs/14) | ended on `readyForAgent`; fails only on the tracker file, which the stand-in does not change |
| 17:18:14 | converge | the real agent, on the chart of round 2 | `check.sh <work> claude real-bug` (logs/15) | PASS, `readyForAgent`, seen at 17:19:54 |
| ~17:20 | converge | the path generator still searching after more than 5 min: stopped by me | (logs/12, empty) | no paths |
| 17:21:17 | restart 3 (level 1) | `Weigh` for ordered states only, `Gate` split into `Gate` and `Judge` (CONTRACTS.md, round 3) | `check.sh --static` (logs/16), `$K diff`, `$K freeze` | static: ok, 19 warnings; 2 changes; froze 31 parts, then unchanged |
| ~17:21 | converge | paths generated, in the background | `check.sh --static --paths` (logs/17) | 6 generated, 6 pass, 58 not generated; 444 s |
| ~17:21 | converge | the real agent on the chart of round 3 | `check.sh <work> claude real-bug` (logs/18) | PASS, `readyForAgent`, seen at 17:23:03 |
| 17:21:37 | converge | mapping and contracts updated | `check.sh --mapping` | MAPPING.md: ok |
| ~17:23 | converge | two more real paths, for `Survey` and the ordered branch | `check.sh <work> claude real-attention real-reject` (logs/19) | PASS `listed`, PASS `rejected`, seen at 17:24:12 |
| 17:30:15 | converge | declines written as `status == "declined"`, more stand-in rows, three hand paths | `check.sh <work> scripted …` (logs/20) | 3 PASS; `real-reject` fails on the tracker only, as expected of a stand-in |
| ~17:30 | converge | paths generated again | `check.sh --static --paths` (logs/21), `$K diff` | static: ok; 29 generated, 29 pass, 19 not generated; 46 s; contracts unchanged |
| ~17:30 | converge | the three real paths on the final chart | `check.sh <work> claude real-attention real-bug real-reject` (logs/22) | 3 PASS: `listed`, `readyForAgent`, `rejected` |
| ~17:33 | converge | every scripted path | `check.sh <work>` (logs/23) | 32 PASS; exit 1 for 6 AMBIGUOUS lines between generated paths |
| 17:33:49 | converge | last checks | `check.sh --mapping`, `$K diff` | ok; unchanged, STUBS none |
| 17:34:28 | converge | RESULT.md and this log | Write | – |

## Where I did not follow the skill or the task

- The log was written in blocks, not one entry per action.
- `$K diff` and the static check ran after each level, not after each part (see the splice friction below).
- The outputs of `$K`, `scopes`, `sequence`, `--mapping` and the owner call are not in `logs/`; only `check.sh` runs are.
- The contracts were frozen before `CONTRACTS.md` existed: I wrote it during step 5, from `$K show`. The rough `MAPPING.md` came late too, after the chart instead of before it.

## Friction

The three that cost most:

- FRICTION: `--paths` hides three limits that decide what it can generate. (1) It takes a form's decline only from the text `status == "declined"`, not from `status in ["declined", "expired"]`, which the engine's own examples (Proposal, Newsletter) use. (2) It tries 10 inputs per step, so stand-in rows must offer each choice. (3) It ignores that two decisions depend on one variable, and searches impossible routes until its budget runs out. Result: more than 5 min without output, then 444 s for 6 paths. After rewriting the declines and adding rows: 46 s for 29. `tables.md` and `testing.md` say none of this.
- FRICTION: refining a stub into an agent always changes its contract as `$K` counts it. A rule checking the file its own state writes becomes a read; an inlined group's inside cells count as reads and writes across its border; the bound of an agent's rounds adds `checkFailed`. Most changes of restarts 1 and 2 have nothing to do with the source. I froze the new contracts and said so in the change log. `$K` should leave out a part's own outputs and a group's inside cells.
- FRICTION: a stub cannot carry the routes its refined part needs. `revise` is refused while the leaf is a stub (M2), and an end `checkFailed` is an error (END UNREACHED). So a part cannot be refined by `splice` alone: its parent's transitions must change with it, and `splice` never touches them. I rewrote the whole chart per level instead of splicing part by part.

The others:

- FRICTION: optional file inputs (`"required": false`) are not reads for the scope analysis, so a stub declaring them gives a D2 error and `$K show` leaves them out. In the stub of `Settle` I read the files in the form's message.
- FRICTION: a stub's missing decline rule is by design (stub.md), but the static check prints a DECLINE warning for every stub: 20 lines of noise at level 1.
- FRICTION: a parameter object with `properties` cannot be read by a computed key (`r in params.labels`: no such overload); as a plain map, the case generator cannot fill it. I read it as `vars.labels` and gave the schema `required` keys and a hand case.
- FRICTION: `--static` says `static: ok` where `check.sh <work>` stops with LAYERS FAILED: the first accepts events proved with route data, the second wants hand cases. Five more hand cases needed.
- FRICTION: `--paths` writes file contents from the literals in the rules (headings first), so a rule such as `startsWith` with a constant beside `hasHeading` has no solution. I reworded the rules of `Survey`, `Draft` and `Post`.
- FRICTION: the generated paths make the full check exit 1 with AMBIGUOUS lines, since they carry no `visits`. Left as they are.
- FRICTION: the generator takes its start parameters from the first hand path, so once a hand path gives `labels` it cannot reach `unconfigured`. A hand path covers it.
- FRICTION: a scripted run of a `real-*` path overwrites the real run's home and log. I ran the three real paths again afterwards.
- FRICTION: the skill says to put questions to the owner in step 2, but not what the file should look like; I wrote numbered questions with a proposed answer each, and it worked.

## Totals

| what | count |
| --- | --- |
| validate attempts | 23, all inside `check.sh`; none on its own |
| `check.sh` attempts | 26: 15 `--static` (3 with `--paths`, one of them stopped), 8 runs of paths (4 with the real agent), 3 `--mapping` |
| contract diffs (`$K diff`) | 10, of which 6 found changes |
| restarts | 3, all from level 1 |
| sub-agents | 0 |
| wall time | 17:00:19 to 17:34:28 and this last edit: about 35 min |
