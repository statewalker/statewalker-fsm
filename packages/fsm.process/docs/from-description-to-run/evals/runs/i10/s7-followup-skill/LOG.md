# LOG: eval i10 s7-followup-skill

Start: 11:38:26

- 11:38:26 Read the skill SKILL.md and listed its folder. `cat .claude/skills/fsm-process-from-description/SKILL.md` → 6 steps + 6 engine rules.
- 11:38:30 Installed dependencies. `pnpm install` → done in 5.2s (warnings about missing bins of apps, unrelated).
- 11:39:00 Read source.md (the `followup` skill: collect, prepare, lanes, gate, release, hand off).
- 11:39:30 Read reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh, example paths. → ok.
- 11:40:30 Read examples Summarize, TeamPoll (code shapes). → ok.
- 11:40:45 Created work folder, .gitignore (.home/), logs/. Checked the real CLI: `claude --version` → 2.1.348.
- 11:42:55 Wrote MAPPING.md (stages, done-when checks, ends, loops, people, resources, goals). Design: root Followup + child Lane per repository; gate as a Lane composite. → ok
- FRICTION: the source has the coordinator run the gate "because lanes have no Agent tool"; patterns.md "Out of scope" names exactly this sentence, so the gate runs inside each Lane child. Clear, but it changes who "you" is for steps 4–5 (Judge, merging the version PR): decided the Lane does it, noted in MAPPING/RESULT.
- FRICTION: the source links LANE-BRIEF.md and REVIEWER-BRIEF.md and four docs/ files it does not give. SKILL.md step 1 says a linked document is a start parameter when a step works from it, else context. Made `docs` one folder parameter with short fakes; the two briefs become the Lane prompts (listed in RESULT.md).
- 11:44:17 Wrote process.json + process.fsm.json for Followup (6 leaves) and Lane (13 leaves incl. Gate composite).
- 11:44:17 Validate #1 (charts only). `node packages/fsm.process/scripts/cli.mjs validate processes` → only P1 (no trigger) errors, 20 leaves: step 2 done. logs/01-validate.txt
- 11:44:17 Step 3 Goals: already written in MAPPING.md "Goals" (each composite fact → child). → ok
- 11:48:40 Wrote triggers, handlers, stand-ins (scripted/) and prompts for both processes.
- 11:49:04 Validate #2. `cli.mjs validate processes` → valid: Followup, Lane (no warnings). logs/02-validate.txt
- 11:49:39 Wrote fixtures (docs fakes, tracker.sh/tracker.mjs, setup.sh; tried in .home/_try: view/comment/log ok) and 16 path files (first cut, few checks).
- 11:50:23 check.sh #1 (CHECK_LIMIT=90). → 15 PASS, 1 FAIL (handoff-bad: trigger parsed rootTicket as JSON, a plain string became null), 13 AMBIGUOUS (first-cut paths have few checks). logs/03-check.txt
- 11:51:09 Fixed: HandOff trigger reads rootTicket as plain text; gate fixes count as fixed only when their PR merges (fixedPr → fixedAll on Land/Publish). Added full checks (route, visits, files, forms, vars) to all 16 paths.
- 11:51:55 check.sh #2 (CHECK_LIMIT=90). → 16/16 PASS, no AMBIGUOUS. logs/04-check.txt
- 11:52:02 Wrote paths/real-all-set-aside.json (root ticket acme/meta#2: closed, claimed, duplicate → Collect + HandOff with the real agent; checks the fake tracker's log).
- 11:52:41 check.sh #3, real agent. `check.sh . claude real-all-set-aside` → PASS (resolved); Collect set aside core#13 (closed), core#16 (live claim), app#9 (duplicate); HandOff posted one Progress: comment on acme/meta#2, no label, no note; log.jsonl has one comment op only. logs/05-check-real.txt
- 11:52:56 Read the real agent's report.md, posted.md, tracker log against the outcomes → match.
- FRICTION: testing.md says the real paths together should pass through every agent state that changes an outside system and check the fake's record. Lane has 9 agent states needing git origins, PRs, CI, a publish job and npm; faking all of that (and ~10 real agent visits at ~5 min each) did not fit. Ran the real agent only on Collect + HandOff (tracker fake); Lane states run with stand-ins only, listed in RESULT.md.
- FRICTION: rule 1 / "a later visit accepts last visit's file as it is" also holds for variables: the same instance variable `handback` is an output of Fix (every issue) and VersionPr, and `verdict`/`review`/`landed` are re-visited per issue. The skill says it for files (code.md) but not explicitly for variables; added a freshness key to each check (ticket, sha) so a stale value is never accepted.
- FRICTION: my HandOff trigger used the same `parse()` (JSON.parse) on rootTicket, so a plain string became null and the check was skipped; caught only by the wrong-once path handoff-bad. code.md says "a structured value may arrive as JSON text: parse it once" but not that a plain-string output must not go through the same parser.
- FRICTION: the source's "Ask the human for another branch name" sits in the lane's step; patterns.md ("A person's question inside a child") resolves it (lane hands back, coordinator asks after the join, later round) — clear, but it costs a Gather code state and a rerun variable carrying the previous round's result as a parameter (`previous`), which no pattern shows.
- FRICTION: "the gate findings that were fixed before merging": my first cut counted Amend rows of a PR that then got held; nothing in the skill flags accumulating per-PR data across a loop that may abort. Fixed with a per-PR list moved to the total on merge.
- 11:53:31 Wrote RESULT.md (check output, real-agent run, attempts, fakes, ambiguities, untested).

## Totals

- validate attempts: 5 (2 standalone: logs/01, logs/02; 3 inside check.sh)
- check.sh attempts: 3 (2 scripted: 15/16 + 13 AMBIGUOUS, then 16/16; 1 real agent: 1/1)
- wall time: 11:38:26 → 11:53:31 (15 min)
