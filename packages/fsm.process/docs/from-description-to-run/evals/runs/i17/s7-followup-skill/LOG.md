# LOG — eval i17 s7-followup-skill

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i17/s7-followup-skill` (`<work>` below).
`FSM="node packages/fsm.process/scripts/cli.mjs"`, `CHECK=.claude/skills/fsm-process-from-description/scripts/check.sh`.

| time | action | command | result |
| --- | --- | --- | --- |
| 01:33:12 | start; branch check | `git status` | detached at claude/quirky-bohr-jqqi84, clean |
| 01:33:12 | install | `pnpm install` | done in 11.1s (2 bin warnings for vscode app, harmless) |
| 01:33:28 | read skill | `cat SKILL.md` | 6 steps, branch files listed |
| 01:33:28 | read source | `cat evals/scenarios/s7-followup-skill/source.md` | agent skill "followup": lanes per repo, gate, release, hand off |
| 01:33:50 | read references | `cat reference/*.md` | all nine read: source has people (human), agents, children (lanes), outside (tracker, git, CI, npm), waits (CI, publish), shapes (shared gate) |
| 01:34:20 | read example | `cat example/**` | Talk/Programme/Notes shapes, check.sh, MAPPING.md shape |
| 01:34:52 | create work folder, .gitignore | `mkdir -p logs; printf '.home/\n' > .gitignore` | ok |
| 01:38:42 | read examples/processes/Triage (ask tool), mapping.mjs, trace.mjs | `cat …` | lint rules understood |
| 01:38:42 | design: root Followup (Collect, Prepare, Lanes, Gather, BranchAsk, Draft, Checkpoint, Outcome) + child Lane per repo (Pick, Fix, Gate{Review,Judge}, Land, Hold, VersionPr, AwaitLower, Release, Stopped, Record) | `(thinking)` | 11 agent states; fakes: scripted JSON first, fake gh/npm for the real path |
FRICTION: source is an agent skill whose subagents (lanes, reviewers) are themselves agents; the skill (agents.md) says 'its one agent is one role', silent on a skill that drives several subagent roles. Did: one role per actor the source names (coordinator = 'you', lane, reviewer, human).
| 01:42:19 | write MAPPING.md, Followup + Lane charts | `Write` | two processes, 25 leaves |
| 01:42:19 | validate #1 (chart only) | `$FSM validate <work>/processes > logs/01-validate-chart.txt` | only P1 and A3 (step 2 done) |
| 01:42:25 | mapping lint (step 3) | `check.sh --mapping <work> > logs/02-check-mapping.txt` | every chart key present; only "no path file paths/<name>.json" lines (paths come in step 5) |
FRICTION: step 3's done-when ("check.sh --mapping prints MAPPING.md: ok") cannot hold before step 5, because step 1 asks rows to name the path that checks them ("checked by a path") and the lint fails on path files not yet written. Did: accepted the "no path file" lines at step 3, re-ran the lint after writing the paths.
| 01:42:30 | re-read events (step 3) | edit 3 event descriptions | "X or Y" revise events reworded as one fact (the check failed) |
| 01:48:08 | write triggers, handlers, 11 prompts, stand-ins, tracker.json, lanes.json | `Write` | step 4 code |
| 01:48:08 | validate #2 | `$FSM validate <work>/processes > logs/03-validate.txt` | error P7: stand-in imports node:crypto; replaced by an FNV hash |
| 01:48:24 | validate #3 | `$FSM validate <work>/processes > logs/04-validate.txt` | valid: Followup, Lane (no warnings) |
FRICTION: children.md asks for a path 'forcing the wait' between ordered children, but no path check can assert an order across instances (route is per instance), and a handler recording the wait at entry (heldFor) came out [] although the log shows root.2 entered AwaitLower 30 ms before root.1 wrote its marker (the handler's shared reads finished only when the trigger fired). Did: dropped heldFor; the wait is shown by the run log of path main, noted in RESULT.md.
| 01:49:44 | check.sh main (scripted) #1 | `check.sh <work> main > logs/05-check-main.txt` | PASS main (allMerged); wait for the lower layer seen in the log, heldFor wrong → dropped |
| 01:50:39 | write 8 scripted paths | `Write paths/*.json` | main, three-passes, branch-declined, first-publish, trust-missing, nothing, collect-missing, stopped |
| 01:50:39 | check.sh #2 (all scripted) | `check.sh <work> > logs/06-check.txt` | 7 PASS, stopped: path file not valid JSON (escaping in heredoc) |
| 01:52:03 | check.sh #3 (all scripted) | `check.sh <work> > logs/07-check.txt` | 8/8 PASS, no AMBIGUOUS, no MAPPING.md line (step 5 done) |
| 01:52:03 | claude CLI smoke test | `claude -p 'Reply with pong'` | pong: real agent available |
| 01:52:03 | start step 5b: build the fake GitHub (gh), npm and git origins in fixtures/ | `(writing fixtures/.server/gh.mjs, npm.mjs, setup.sh)` | - |
| 01:54:46 | fake built: gh.mjs, npm.mjs, build.mjs, setup.sh, calc source; tried by hand in a scratch copy | `gh repo clone / pr create / pr checks / pr merge / run list / npm view` | all worked (CI runs npm test on the head, publish on Version packages merge) |
| 01:54:46 | dry-run real-main (scripted) | `check.sh <work> scripted real-main > logs/08-check-real-main-dryrun.txt` | FAIL only on fixtures/.server/log.jsonl checks (what the real agent does to fakes): expected |
| 01:55:32 | check.sh #5 (all scripted, with setup.sh building the fake) | `check.sh <work> > logs/09-check.txt` | 8/8 PASS |
| 01:55:32 | start real agent run (detached) | `nohup check.sh <work> claude real-main > logs/10-check-claude-real-main.txt &` | running |
| 01:57:17 | fake fix while real run goes on | `edit fixtures/docs/projects.md` | real Collect found acme/calc missing from projects.md (assumed layer 1, said so); added |
| 02:03:31 | fake fix | `edit fixtures/.server/src/acme/calc release.yml, ci.yml, package.json` | real reviewer (Review 3) showed release.yml's Node 22 / npm 10 cannot do trusted publishing (needs npm >= 11.5.1): node 24 + repository field |
| 02:05:36 | prompt fix | `edit Lane/prompts/Review.md` | productionPath defined: only the change's own test of its fix (real reviewer set it false on a release finding, forcing reproduce) |
| 02:09:28 | real run #1 ended | `check.sh <work> claude real-main > logs/10-check-claude-real-main.txt (full log logs/10-real-main-run1-full.txt)` | FAIL: expected allMerged, got waitingOnHuman: gate held the version PR (fake's release.yml on Node 22 cannot trusted-publish; the fake was wrong) |
| 02:09:41 | real run #2 started (detached), after fake + Review prompt fixes | `nohup check.sh <work> claude real-main > logs/11-check-claude-real-main.txt &` | running |
| 02:16:30 | real run #2 ended | `check.sh <work> claude real-main > logs/11-check-claude-real-main.txt (full log logs/11-real-main-run2-full.txt)` | PASS real-main (allMerged); 16 agent jobs by claude; Hold not run by a real agent |
| 02:17:17 | final scripted check.sh, mapping lint, validate | `check.sh <work> > logs/12-check.txt; check.sh --mapping > logs/13,15-check-mapping.txt; validate > logs/14-validate.txt` | 8/8 PASS; MAPPING.md: ok; valid: Followup, Lane |
| 02:17:55 | write RESULT.md | `Write RESULT.md` | summaries, counts, fakes, decisions, real-agent report |

FRICTION: shapes.md's "shared chain" (one composite, a `kind` variable, exits routed by `kind` after it) fits the gate, but the skill is silent on a loop that leaves the shared composite and comes back (re-verify goes out to Fix or VersionPr and back into the gate). Did: two routing decisions after the gate (`MergeRoute`, `FixRoute`), the pass counter outside the gate.
FRICTION: outside.md's rule to try every check the fake offers, "tool versions that support the documented mechanism", was easy to miss for a workflow file nobody runs; the real reviewer caught it (Node 22 / npm 10 cannot trusted-publish), which cost one real run. Did: fixed the fake, reran (2 real runs in all).
FRICTION: the reviewer's flag `productionPath` (from "a test that exercises the code without the production path") was read by the real agent for its own reproduction of a release finding; the skill gives no advice on phrasing flags a trigger reads so they apply to one kind of finding only. Did: defined the flag in the Review prompt.

## Totals

- validate attempts (by hand): 4 (logs/01, 03, 04, 14); each check.sh run validates again.
- check.sh attempts: 8 (5 scripted, 1 scripted dry run of real-main, 2 with claude on real-main), plus 3 `check.sh --mapping`.
- paths: 8/8 scripted PASS; real-main PASS on the second real run (first: waitingOnHuman, fake wrong).
- wall time: 01:33:12 → 02:17:55.
