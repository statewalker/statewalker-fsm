# LOG: A2 / s5-report-generation

`<skill>` = `packages/fsm.process/docs/from-description-to-run/alternatives/A-skill/skill`, `FSM` = `node <repo>/packages/fsm.process/scripts/cli.mjs`, `<work>` = this folder.
Entries were written in two batches (this file was first written during the real run), from the times `date` gave at each stage; `~` marks a time between two such readings.

| time | action | command | result |
| --- | --- | --- | --- |
| 17:37:04 | start; read SKILL.md, source.md, the skill's file list | `date`, Read, `ls -laR <skill>` | ok |
| ~17:37 | read chart, tables, testing, people, agents, children, shapes; the example | `cat <skill>/reference/…`, `tail example/…` | outside.md and waits.md not read: the source has no outside system and no wait |
| ~17:37 | listed the examples and, by mistake, `runs/A2` recursively | `ls -R …/examples/processes …/runs/A2` | file names of earlier runs seen; none of their contents read |
| ~17:38 | read Newsletter, NewsSection, standins.ts, check.sh, mapping.mjs, ask-owner.sh, parts of authoring.md and data-scopes.md | `cat`, `sed -n` | ok |
| 17:38:55 | wrote MAPPING.md and both charts and manifests | Write | steps 1 to 3 |
| 17:40:34 | validate 1 | `$FSM validate --strict <work>/processes` → `logs/01-validate.txt` | only A3 and E1 on the four agent states without prompts, as step 2 expects |
| 17:40:34 | mapping lint | `check.sh --mapping <work>` → `logs/02-check-mapping.txt` | `MAPPING.md: ok` |
| ~17:41 | wrote prompts, stand-ins, cases.json; copied standins.ts to both `lib/` | Write, `cp` | step 4 |
| ~17:41 | validate 2 | → `logs/03-validate.txt` | `valid: Report, ReportSection` |
| 17:41:37 | check 1 (full) | `check.sh <work>` → `logs/04-check.txt` | 3 paths PASS (smoke `approved`); 2 advisory findings; proof 3/6 |
| ~17:42 | more rule cases; five paths of my own and the real path | Edit, Write | |
| 17:43:02 | check 2 (full) | → `logs/05-check.txt` | 10 paths PASS; the same 2 findings; proof 3/6 (contested in RESULT.md) |
| ~17:43 | check 3: dry run of the real path | `check.sh <work> scripted real-changes` → `logs/06-check-dry-real.txt` | `PASS real-changes (approved)` |
| 17:43:26 | check 4: real agent, in the background | `check.sh <work> claude real-changes` → `logs/07-check-claude.txt` | `PASS real-changes (approved)`, ended by 17:44:54, 14 agent calls |
| ~17:45 | read the real run's report.md, verdicts and history; stopped the log monitor | `inspect`, `grep` | matches the outcomes |
| ~17:45 | wrote RESULT.md | Write | step 6 |

## Friction

- FRICTION: the task names skill v20; SKILL.md's title says v21 and testing.md's title says v20. Followed the files as they are.
- FRICTION: testing.md does not say that the path generator **writes into `scripted/standins.json`**: check.sh reformats the file and puts rows gated by `path` ahead of mine. Kept them.
- FRICTION: the generator gives up where an agent's list must match an earlier answer ("no schema-minimal output of its agent takes outlined"), and later at `Sections` ("no child end makes its join take written"), although `ReportSection` ends `published`. No loop through a person at the final approval, and no `approved` path besides the smoke, was generated, while the skill says "Write no path files from scratch". Wrote `loops`, `abandoned-outline`, `abandoned-final`, `incomplete`, `child-failed` by hand.
- FRICTION: layer 2 types `vars.sections` as a list of strings (`sections=["x"]`) in `Sections`, though `Outline` declares its schema; hence a false GAP and SET FAILS. Rule cases with real sections do not silence them. Contested.
- FRICTION: proof.md says `approved`, `incomplete`, `childFailed` have "no route that walks with the data", breaking at `Outline:outlined`, in the same check that generates and passes a smoke path to `approved`. Adding matching Brief and Outline cases did not help. Contested.
- FRICTION: testing.md says an agent's outputs in a case go in `"outputs"` (or `"vars"`); the shared generator bundled with the skill reads only `"vars"` (`CASE FAILS … verdict=absent`, only in `logs/check/shared-static.txt`). Used `"vars"`.
- FRICTION: the skill does not say what to do when a child ends without its result and the source names no end for it, beyond `childFailed`: a child ending `checkFailed` needs a join event and an end the source lacks. Added `incomplete`.
- FRICTION: the generated smoke answers `questions` with the field's description, its `${…}` left unexpanded. Harmless here.
- FRICTION: SKILL.md says the role starting the run gives "its input start parameters", while people.md makes what a person fills in a form; the source has the brief as step 1. Chose the form.
- FRICTION: the engine cannot show an agent the run's shared data, and the skill does not say so where an agent must read what children wrote. Added `Collect`, a `write` into the instance's `body.md`.

## End

17:45:30: final mapping lint, `check.sh --mapping <work>` → `logs/08-check-mapping.txt`: `MAPPING.md: ok`. No background command left running.

Totals: validate attempts 2; check.sh attempts 6 (two `--mapping`, two full, one dry run, one real agent); wall time 17:37:04 to 17:45:30, 8 min 26 s.
