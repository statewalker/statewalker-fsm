# LOG — eval i7 s7-followup-skill

Start: 01:35:47

- 01:35:47 — pnpm install at repo root. `pnpm install` → Done in 4.4s (2 WARN: bin links for apps/fsm-process-explorer|debugger, dist missing; harmless).
- 01:35:50 — Read SKILL.md. `cat .claude/skills/fsm-process-from-description/SKILL.md` → 6 steps, 4 reference files.
- 01:36:10 — Read source.md (followup skill). → agent skill, 6 steps, lanes, gate, release, handoff.
- 01:36:30 — Read reference/chart.md, patterns.md. → format and patterns.
- 01:36:50 — Read reference/code.md, testing.md, scripts/check.sh. → code shapes and path files.
- 01:36:08 — Read examples Summarize (chart, trigger, handler, stand-in, prompt), Talk triggers. → agent-state shape.
- 01:36:08 — Created work folder, .gitignore (.home/), logs/. → ok
- 01:40:01 — Read examples Trip, TeamPoll triggers, method README §1. Checked `which claude` → /opt/node22/bin/claude 2.1.347 (real agent available).
- 01:40:01 — Design: root Followup (Collect, StartLanes, Gather, Handoff) + child Lane per repository (Prepare, NextIssue, Fix, Gate{Review,Judge,Rework}, Land, VersionPr, Release, Hold, AskBranch, Report); one fake tracker (repos as git repos, issues as JSON, npm registry folder) built by fixtures/setup.sh from Followup/scripted/tracker.json.
- FRICTION: the source's gate is run by the session "because lanes have no Agent tool"; patterns.md (Out of scope) names exactly this sentence, so the gate (Review, Judge, Rework) sits inside the Lane child. Clear, but SKILL.md step 1 itself does not say the split is out of scope — only patterns.md does.
- FRICTION: the source links seven documents it does not include (docs/process/README.md, merging.md, prevention.md, handoffs.md, docs/agents/issue-tracker.md, docs/projects.md, LANE-BRIEF.md, REVIEWER-BRIEF.md). SKILL.md says "a document it links but you do not have is a start parameter"; I made one parameter `docs` (a folder) and wrote short fake versions in fixtures/docs/ so the real agent has something to read. The skill is silent on whether to fake linked documents.
- 01:40:53 — Step 1: wrote MAPPING.md (47 rows, 7 ends, 4 loops, people, resources, Goals). → done
- 01:42:38 — Step 2: wrote process.json + process.fsm.json for Followup and Lane; validate #1. `$FSM validate processes` → only 16 × P1 (no trigger yet): chart done. Full output logs/01-validate-chart.txt.
- 01:42:38 — Step 3: Goals section already in MAPPING.md (every fact of Followup, Gate, Lane outcomes has a child). → done
- 01:44:47 — Step 4: wrote triggers + handlers (Followup, Lane), 11 prompts.
- 09:36:14 — (next day, after a usage-limit pause) Parent session message: merged origin/claude/quirky-bohr-jqqi84 (engine renamed to packages/fsm.process, @statewalker/fsm.process). `git fetch … && git stash -u && git merge --no-edit FETCH_HEAD && git stash pop` → merged; work folder moved with `mv` to packages/fsm.process/docs/from-description-to-run/evals/runs/i7/s7-followup-skill (untracked, so not git mv); imports fixed with sed; `pnpm install` → Done in 4.5s. Skill diff vs v7: path renames only.
- FRICTION: an `rm -rf packages/fsm-process.core` (the old, now-empty package folder holding only ignored node_modules/tmp) was blocked by the auto-mode classifier; left it in place (ignored files, not committed).
- 09:38:20 — Step 4: wrote stand-ins (Followup/scripted/followup.ts + tracker.json, Lane/scripted/lane.ts); validate #2. `$FSM validate processes` → valid: Followup, Lane (no warnings). logs/02-validate.txt
- 09:38:40 — Wrote fixtures/docs (8 fake documents) and fixtures/setup.sh (tracker from Followup/scripted/tracker.json: issues, git remotes with ci.sh, publish.sh, npm/). Tried it once on a scratch copy: `WORK=… sh setup.sh; sh ci.sh; sh publish.sh acme/core; sh publish.sh acme/api` → ok / published / 404 as designed.
- 09:38:53 — check.sh #1 `CHECK_LIMIT=90 check.sh .` → validate ok, build ok, no paths (paths/ was missing: empty folders were not carried over by the move). logs/03-check.txt
- 09:39:57 — check.sh #2 `CHECK_LIMIT=90 check.sh .` → 9 PASS, 2 FAIL (collect-retry: got failed; trust-missing: got failed), 10 AMBIGUOUS (paths had no checks yet). logs/04-check.txt
- 09:39:57 — inspect: `$FSM inspect <run> --home .home/trust-missing --history` → stand-in threw "tracker unreadable": my /missing/ test matched the path name "trust-missing" (my bug, fixed to /\/missing$/). collect-retry: read agent.Collect.2.json → the rejection reason arrives under "## How the previous visit ended", not "## Your previous attempt was rejected".
- FRICTION: code.md (stand-in example) and patterns.md say a reason reaches the agent under "## Your previous attempt was rejected … Fix exactly this."; the engine now writes "## How the previous visit ended … check the inputs before you act on it." A stand-in that greps the documented header never sees the reason. Fixed my stand-in to accept both headers.
- 09:40:59 — Added checks (route, visits, children, vars, files, forms) to all 11 paths from the runs' route lines; check.sh #3 `CHECK_LIMIT=90 check.sh .` → 11/11 PASS, no AMBIGUOUS, 2 NOTE (all-merged vars that every allMerged path holds). logs/05-check.txt
- 09:41:46 — check.sh #4 (full, default limit) → 11/11 PASS, no AMBIGUOUS. logs/06-check.txt; logs/check/summary.txt
- 09:41:54 — Step 5b: wrote paths/real-trust-missing.json (acme/api#8: issue lands, publish 404 → npm trust steps); checks on the fake tracker (issue closed, PR 108 merged, PR 900 carries the trust commands) and report.md. Running `check.sh . claude real-trust-missing` in the background.
- 09:51:09 — Real-agent run finished (~9 min). `check.sh . claude real-trust-missing` → FAIL (route root.1/Release:held not found): ended waitingOnHuman as expected, but the version PR's Judge decided waitOnHuman (Hold → laneStopped) before Release ran. Full output logs/07-real-trust-missing.txt; summary logs/check/summary-claude.txt. Read every agent's outputs (jobs/agent.*.json), report.md, verdict.md and the fake tracker: issue 8 claimed and closed, PR 108 merged with 5 gate-line rows, PR 900 open with a Waiting on human comment carrying the npm trust steps.
- FRICTION: my fake leaks the answer: repo.json says trustedPublisher:false and publish.sh embeds the trusted map, so Prepare predicted the 404 in repo.md and the Judge held the version PR at the gate instead of letting Release meet the 404. testing.md says to "build the fakes with the cases the prompts must tell apart" but says nothing about hiding a fake's internals from agents that can read the whole folder. Not re-run (documented in RESULT.md instead, as step 5b allows).
- FRICTION: the real Judge also put "set trustedPublisher: true in repo.json / publish.sh" into the human's steps — a fake's mechanics leaking into the output the human reads.
- 09:51:09 — Step 6: wrote RESULT.md.

## Totals
- validate attempts: 2 standalone (logs/01, logs/02) + 5 inside check.sh (each check.sh validates first) = 7; failing: 1 (only P1 before code, as planned).
- check.sh attempts: 4 scripted (logs/03 no paths, logs/04 9/11, logs/05 11/11, logs/06 11/11) + 1 real agent (logs/07) = 5.
- Wall time: 01:35:47 → 01:58 (day 1, then a usage-limit pause) and 09:35 → 09:51:09 (day 2): about 23 + 15 ≈ 38 minutes of work; elapsed clock time spans two days because of the pause.
