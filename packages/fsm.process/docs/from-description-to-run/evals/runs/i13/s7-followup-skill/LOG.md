# LOG — eval i13 s7-followup-skill

Start: 14:06:18

| time | action | command | result |
|---|---|---|---|
| 14:06:18 | Read skill SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 4 reference files |
| 14:06:40 | Created work folder, .gitignore, pnpm install | `pnpm install` | Done in 4.9s (bin warnings for apps/*, harmless) |
| 14:06:40 | Read source | `cat .../s7-followup-skill/source.md` | followup SKILL.md: 6 steps, lanes, gate, release, handoff |
| 14:07:30 | Read reference chart.md, patterns.md, code.md, testing.md, check.sh | `cat reference/*.md scripts/check.sh` | read whole |
| 14:08:20 | Read examples TeamPoll, Summarize; copied skill example to scratchpad and ran check.sh on it | `check.sh <scratch>/example` | validate ok, build ok, 2/2 PASS: tooling works |
| 14:08:30 | Checked real agent CLI | `which claude` | claude 2.1.348 available |
| 14:09:35 | Read engine README sections (rules, watch keys), Trip example | `sed -n 130,200p README.md` | job:/child: semantics confirmed |
| 14:12:17 | Step 1: wrote MAPPING.md (46 stage rows, lists, done-whens, otherwise, ends, loops, people, resources, Goals) | Write MAPPING.md | two processes planned: Followup (root), Lane (child per repo) |
| 14:14:03 | Step 2: wrote Followup and Lane process.json / process.fsm.json | Write | 7 root states, 16 Lane states (Gate composite of 5) |
| 14:14:05 | validate #1 (chart only) | `$FSM validate <work>/processes` | 26 errors, 0 warnings (logs/01-validate.txt) |
| 14:14:52 | Step 3: goals read-through (Goals section in MAPPING.md); validate #1 shows only P1 (26, no trigger yet) | read | no change |
| 14:16:49 | Step 4: wrote triggers + handlers for Followup and Lane | Write | - |
| 14:16:58 | validate #2 (triggers + handlers, no prompts yet) | `$FSM validate <work>/processes` | valid: Followup, Lane; 0 warnings (logs/02-validate.txt) |
| 14:19:02 | Wrote world.json (fake's source) and stand-ins for both processes | Write | - |
| 14:19:02 | validate #3 (stand-ins in) | `$FSM validate <work>/processes` | valid, 0 warnings (logs/03-validate.txt) |
| 14:19:48 | Wrote 13 prompts (2 Followup, 11 Lane) | Write | - |
| 14:19:48 | Wrote 14 scripted path files | Write | - |
| 14:22:37 | check.sh #1 (CHECK_LIMIT=90) | `check.sh <work>` | 12/14 PASS; blocked-branch got failed; two-lanes NOT ENDED (logs/04-check.txt) |
| 14:22:59 | Fixed: AskBranch outputs all optional (rule 1 on unusable answer); WaitLower reads the folder with d.list("shared:/released") | Edit | - |
| 14:22:59 | FRICTION: code.md says `file:/<folder>/*` (and shared) "gives the folder's listing" through d.get; in the engine d.get on a /* key reads a file named '*' (undefined), so WaitLower waited forever (two-lanes NOT ENDED). Instead: d.list("shared:/released") (found in src/definitions/trigger-api.ts watchFolder). | - | - |
| 14:23:11 | check.sh #2 (two paths) | `check.sh <work> two-lanes blocked-branch` | two-lanes PASS; blocked-branch FAIL: root.2 never ran (logs/05-check-some.txt) |
| 14:23:19 | Fixed: Lane Report kept only ref/title of the remaining issues, so the round-2 lane had no number (Fix check 'no pull request number' → checkFailed) | Edit handlers/main/lane.ts | - |
| 14:24:17 | check.sh #3 (all) | `CHECK_LIMIT=90 check.sh <work>` | 14/14 PASS, no AMBIGUOUS (logs/06-check.txt) |
| 14:24:58 | Added mixed-lanes path (three lanes ending finished/broken/blocked) and round-data checks on blocked-branch; check.sh #4 | `check.sh <work> mixed-lanes blocked-branch` | 2/2 PASS (logs/07-check-some.txt) |
| 14:27:17 | Built fakes: fixtures/seed (acme-hub docs, acme-core repo), bin/gh + gh.cjs (issues, PRs, CI, publish job), bin/npm (view), setup.sh from world.json | Write | - |
| 14:27:17 | Tried the fake by hand in a scratch copy: clone, PR, checks, record, merge --match-head-commit, close, version PR, publish job, npm view | manual gh/npm calls | first try CI failed (`node --test test/` is not valid on Node 22); fixed to `node --test`; second try: every step works, log.jsonl records each op |
| 14:27:32 | check.sh scripted on the real path | `check.sh <work> scripted real-single-clean` | run goes through to resolved; only the fake's record checks fail, as expected (logs/08-check-real-scripted.txt) |
| 14:27:32 | Step 5b: real agent run started | `CHECK_LIMIT=3600 check.sh <work> claude real-single-clean` | (running) |
| 14:37:34 | Real run: the Publish agent polled `gh run list … --json` grepping for compact `"status":"completed"`; the fake pretty-printed JSON, so the loop never matched (real gh prints compact JSON when piped). Fixed the fake (compact when not a TTY) and copied the fixed gh.cjs into the running world so the run could continue | Edit fixtures/bin/gh.cjs | - |
| 14:40:16 | Real run #1: PASS (resolved) in ~14 min; 11 agent calls; read plan.md, report.md, prep.md, review.md, verdict.md and the jobs' outputs (copies in logs/real-files/) | `CHECK_LIMIT=3600 check.sh <work> claude real-single-clean` | PASS (logs/09-check-real-claude.txt) |
| 14:40:16 | Reading the real verdicts: the judge marked 3 out-of-scope release-path findings 'file as a new issue', but no state files them (log.jsonl has no issue.create): a gap against source 'Problems outside an issue's scope … become new issues … after a duplicate check'. Fix from the mapping: row 43 → Merge (issue PR) and Publish (version PR) file the judged out-of-scope findings before merging, return `filed`, checked by their triggers | read | gap found |
| 14:40:22 | Edited MAPPING row 43, Lane chart (Merge/Publish descriptions, outcomes, outputs), triggers (Judge: out-of-scope reason form; Merge/Publish: filed count ≥ out-of-scope findings), prompts (Judge, Merge, Publish), stand-ins and world.json (core#7 reviewer finding out of scope); two-lanes checks the filed acme/core#57 | Edit | - |
| 14:40:22 | validate #4 | `$FSM validate <work>/processes` | valid, 0 warnings (logs/10-validate.txt) |
| 14:41:20 | check.sh #5 (all scripted) | `CHECK_LIMIT=90 check.sh <work>` | 15/15 PASS, no AMBIGUOUS (logs/11-check.txt) |
| 14:41:20 | Real run #2 started (clean fake, the filing fix in) | `CHECK_LIMIT=3600 check.sh <work> claude real-single-clean` | (running) |
| 14:47:51 | Real run #2: PASS (resolved), 11 agent calls, ~5 min; real Publish filed acme/core#17, #18 for the out-of-scope findings | `CHECK_LIMIT=3600 check.sh <work> claude real-single-clean` | PASS (logs/12-check-real-claude.txt) |
| 14:47:51 | Step 6: wrote RESULT.md (summary, real run, counts, fakes, ambiguities, untested routes) | Write | - |

## FRICTION

- FRICTION: reference/code.md says a trigger watching `file:/<folder>/*` (and `shared:/<folder>/*`) gets "the folder's listing" from `d.get`. In the engine `d.get("shared:/released/*")` reads a file named `*` (undefined), so `Lane/WaitLower` never fired and two-lanes hung (NOT ENDED). Instead: `d.list("shared:/released")` (found in `src/definitions/trigger-api.ts`, `watchFolder`). patterns.md's fan-out ordering ("watches `shared:/<folder>/*` until the children before it wrote their file") leads straight into this.
- FRICTION: SKILL.md rule 1 + patterns.md "Asked until given": a form re-asked by its own trigger (`AskBranch` → `unusable`) assigns only a note, so a required output (`asked`) does not change on the first visit and the state fails (`declared outputs did not change`; blocked-branch got `failed`). The pattern does not say to mark the form state's outputs `"required": false`; I did that.
- FRICTION: testing.md says to try the fake by hand and "a fake shows only what the real system shows", but is silent on output format. My fake `gh` pretty-printed `--json`; real gh prints compact JSON when piped, and the real `Publish` agent's poll loop grepped for `"status":"completed"` and spun for minutes. I fixed the fake (compact when not a TTY) and patched the running world; then reran the real path cleanly.
- FRICTION: a mapping gap (reviewer's out-of-scope findings → "become new issues") passed steps 1 and 3 and all 15 stand-in paths: the stand-ins mirror my own reading, so only the real agent's verdict ("file as a new issue" with nobody filing) showed it. The skill's goal check (step 3) asks per outcome fact, not per "along the way" rule. I fixed it from the mapping (row 43) down and reran everything.
- FRICTION: the skill wants stand-ins bundled per process ("importing nothing from another's folder"), so `world.json` lives twice (Followup/scripted, Lane/scripted) and must be copied by hand after each change; `setup.sh` reads the Followup copy.
- FRICTION: check.sh's default real-agent limit is 1200 s per path, while testing.md says to allow ~5 minutes per agent state; this path has 11 agent states, so I passed `CHECK_LIMIT=3600` (it needed ~14 min on run #1, ~5 min on run #2).
- FRICTION: chart.md says engine events are declared by the build, and code.md that a trigger returning one (`failed`) declares it; it was unclear whether declaring `failed` in `events` clashes with the build's declaration. It does not (validate stays clean).
- FRICTION: SKILL.md step 1 on agent skills ("a document it links that you lack is a start parameter … with a short fake"): the source links four process docs, two briefs and projects.md, all needed by several steps; I put them in one hub checkout (one parameter `hub`) instead of one parameter per document.

## Totals

- validate attempts: 4 by hand (logs/01, 02, 03, 10) + 8 inside check.sh = 12
- check.sh attempts: 8 (scripted all/some: 5 — logs/04, 05, 06, 07, 11; scripted run of the real path: 1 — logs/08; real agent: 2 — logs/09, 12)
- paths: 15/15 scripted PASS + real-single-clean PASS (claude)
- wall time: 14:06:18 → 14:48:13 (41 min)
