# LOG: A1, s3-triage-skill (skill v20)

Paths are relative to this folder. The log was written up at 16:11 from the `date` calls made along the way; entries with `~` fall between two of them.

| time | action | command | result |
| --- | --- | --- | --- |
| 16:00:01 | start; read SKILL.md, source.md | Read | source is an agent skill |
| ~16:00 | read all nine reference files, the example, check.sh, mapping.mjs, static.mjs, ask-owner.sh, authoring.md (events tables), data-scopes.md, cases.mjs | Read, cat | every branch of the skill applies but children |
| 16:03:38 | designed the chart; grepped the engine for `roles` and the CEL environment | Grep | `roles` on a state is not read by the engine: an annotation |
| ~16:05 | wrote `.gitignore`, `MAPPING.md`, `process.json`, `process.fsm.json` | Write | one process, 19 leaves outside `Show`, 3 inside |
| 16:06 | validate 1 (step 2) | `cli.mjs validate --strict processes` → `logs/01-validate.txt` | A3 (prompts) and E1 (rounds) on the 9 agent states, 2 D2 |
| 16:06:53 | mapping lint (step 3) | `check.sh --mapping` → `logs/02-check-mapping.txt` | `MAPPING.md: ok` |
| ~16:08 | wrote 9 prompts, stand-ins, `cases.json`, the fakes (`gh`, a small repository, three documents) | Write, cp | |
| 16:09:21 | check 1, static | `check.sh --static` → `logs/03-check-static.txt` | A2 ×4, D2 ×2, NO CASE ×5, FLOW ×5, proof 1/13 |
| ~16:09 | removed `Interpret`'s declared `set` variables and two cells; added cases and `_params` | Edit | |
| 16:09:54 | check 2, static | `check.sh --static` → `logs/04-check-static.txt` | validate, routes, cases ok; FLOW ×5; proof 13/13 |
| ~16:10 | took `smoke.json` over (its generated route cannot happen); wrote two more scripted paths and `real-brief.json` | Write | |
| ~16:10 | check 3, full | `check.sh` → `logs/05-check.txt` | PASS smoke (readyForAgent), override-unusual (alreadyImplemented), conflict-rejected (rejected) |
| 16:10:46 | check 4, dry run of the real path | `check.sh <work> scripted real-brief` → `logs/06-check-dry-real.txt` | end and route right; fails the checks on the fake's log (expected) and on #43, missing from the stand-in |
| 16:10:54 | added #43 to the stand-in; started check 5, the real agent, in the background | `check.sh <work> claude real-brief` → `logs/07-check-claude-real.txt` | NOT ENDED: `check.sh` quit the run while `Grill`'s agent was working (friction 0) |
| 16:12:24 | read the run's files, job records and `trace.mjs` | cat, grep | harness fault; also a process defect: #45 and #49 listed without a reply |
| ~16:13 | `Discover` returns `notesAt` and `replyAt`, its table compares them; two cases added | Edit | |
| 16:13:33 | check 6, full | `check.sh` → `logs/08-check.txt` | 3 PASS, proof 13/13, FLOW ×5 |
| ~16:14 | copied the process, paths and fakes to `real-run/`, with `"timeout": "30m"` on the 9 agent states | cp, Edit, diff → `real-run/logs/diff-from-delivered.txt` | the timeouts are the only difference |
| 16:14:15 | check 7, the real agent | `check.sh <work>/real-run claude real-brief` → `logs/09-check-claude-real.txt` | PASS real-brief (readyForAgent), seen at 16:16:16 |
| ~16:16 | added the reply rule to `MAPPING.md`; mapping lint | `check.sh --mapping` → `logs/10-check-mapping.txt` | `MAPPING.md: ok` |
| 16:16:50 | wrote `RESULT.md`, finished this log | Write, Edit | |

## FRICTION

0. FRICTION (most serious): `check.sh` stops a working real agent. `trace.mjs waits` treats job statuses `pending`, `blocked` and `running` as active, but the engine writes `started`, so an agent that logs nothing for 6 seconds is reported as "waits on nothing" and the run is quit. Did instead: ran a copy (`real-run/`) with a 30 minute `timeout` on each agent state, which that test accepts. Its message also names the state as if the chart were at fault.

1. FRICTION: the generated smoke path cannot happen. `static.mjs` combines events per leaf and ignores the variables carrying a decision, so it sends `Interpret:specific` (mode session), then `CheckRoles:override` (mode override), with no answers. Any process with a router and shared steps, the shape `shapes.md` recommends, meets this. Did instead: took the path over by hand.
2. FRICTION: the proof per end has the same blindness. `proof.md` "proves" 13/13 ends, but seven of its routes (every end past `Apply`) hold that impossible step. The skill says to write no path files by hand because the layers prove the routes. Did instead: added two scripted paths (`override-unusual`, `conflict-rejected`) for the main routes the smoke path leaves out.
3. FRICTION: `FLOW UNSET` gives five findings on routes a rule excludes (`reconsidered` needs `mode == "session"`), and offers no way to say so except optional inputs, which would weaken the chart. Did instead: contested in `RESULT.md`.
4. FRICTION: the skill (chart.md, tables.md) says every state declares its writes, a rule's `set` included; on an agent state `validate --strict` refuses exactly that (A2: "keep the trigger's variable undeclared"). Did instead: left them undeclared on `Interpret`.
5. FRICTION: a leaf's file input with `"required": false` does not count as a read in the scope analysis (a variable's does), so `comment.md`, written by `Draft` and read by `Apply`, gets D2 when the root declares it, as the skill asks. Did instead: dropped the declaration from the root's cells.
6. FRICTION: step 2 is "done when validate reports only missing prompts or stand-ins (A3)"; each missing prompt also gives an E1 on `rounds`. Read E1 as part of A3.
7. FRICTION: `NO CASE` for rules reading a map parameter, or a boolean variable used bare (`vars.commentWanted`): the generator has no values for them. A hand case for an agent leaf puts the agent's outputs under `vars`, which testing.md does not say (read from `cases.mjs`).
8. FRICTION: outside.md asks to run each check the fake offers; the commands allowed in this session do not run the fake's tests or its `gh`. Did instead: relied on the real run, whose agents use both.
9. FRICTION: agents.md says files written into the user's project are outputs at the same relative paths, but the source wants them in the project (glossary "inline", the comment linking `.out-of-scope/`). Did instead: `Grill` writes both; the knowledge-base entry is drafted as `out-of-scope.md`, since a rule reads only a literal path, and `Apply` saves it in the checkout.
10. FRICTION: after a real run that does not end, `logs/check/<path>.trace.json` is still the dry run's, with nothing saying so.

## Totals

- validate attempts: 1 direct (`logs/01-validate.txt`), plus the one inside each static, full, dry and real check.
- check.sh attempts: 9 (2 `--mapping`, 2 `--static`, 2 full, 1 dry run, 2 real agent).
- wall time: 16:00:01 to 16:16:50, about 17 minutes.
