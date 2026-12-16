# LOG — eval i8, s5-report-generation

Format: `time — action — command — result`.

- 10:10:40 — start; created work folder and logs/ — `mkdir -p <work>/logs` — ok
- 10:10:40 — install deps — `pnpm install` — done in 4.5s (two bin-link WARNs for unbuilt dist in apps/, harmless)
- 10:11:00 — read SKILL.md — `cat .claude/skills/fsm-process-from-description/SKILL.md` — 6 steps, 6 engine rules
- 10:11:10 — read source — `cat evals/scenarios/s5-report-generation/source.md` — 5 stages, 2 ends (approved, abandoned)
- 10:11:30 — read reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh — ok
- 10:12:30 — read examples Summarize, TeamPoll and skill example/Talk — ok (did not read the 461-line README: SKILL.md calls it "the engine's full method", not required reading)
- 10:13:44 — step 1 MAPPING.md written (18 rows, 5 ends, 9 loops) — Write — ok
- ~10:13:50 — step 2 charts written: processes/Report (8 leaves), processes/Section (3 leaves) — Write — ok
- 10:14:32 — validate #1 (chart only) — `$FSM validate processes` — only P1 errors (11), as step 2 expects — logs/01-validate-chart.txt
- 10:14:32 — step 3 Goals section in MAPPING.md — every fact has a child, every child a fact — ok
- FRICTION: source "After two rounds of fixes the section is accepted as it is" — skill silent on whether a third review happens. Decided: draft → review → fix → review → fix → review; a third "fix" becomes acceptWithNotes (the notes of that third review are the "remaining notes").
- ~10:15:00 — step 4: triggers, handlers, prompts and stand-ins for Report and Section — Write — ok
- ~10:15:10 — validate #2 — `$FSM validate processes` — valid, 1 warning A2 (Outline trigger re-assigned the agent's own output `outline`) — logs/02-validate.txt
- ~10:15:20 — fix: trigger no longer assigns `outline`; handlers parse it (object or JSON text) — python edit — ok
- 10:16:42 — validate #3 — `$FSM validate processes` — `valid: Report, Section`, no warnings — logs/03-validate.txt
- FRICTION: SKILL.md step 4 says "for every agent state … checked by its trigger (a value outside the outcome is sent back or fails)", and step 5 asks one path "per agent check that the stand-in gets wrong once"; Frame's check (no heading, not empty) fails rather than sending back, so no honest input reaches it. Listed it as untested in RESULT.md instead of adding a third bounded loop.
- FRICTION: how an agent returns a *variable* output is not in the skill (only "returns the declared output variables" for the stand-in); found `submit_outputs` in packages/fsm.process/src/node/cli-agent/contract.ts. Prompts say "Return the variable …".
- (note) entries marked `~` had their time estimated after the fact; every other time is from `date +%H:%M:%S`.
- 10:16:46 — step 5: 17 path files written (paths/*.json) — Write — ok
- 10:16:46 — check.sh #1 — `CHECK_LIMIT=90 check.sh .` — 14 PASS, 3 FAIL: final-changes, final-changes-same (got failed), section-bound (got childFailed) — logs/04-check.txt
- ~10:17:40 — inspect — `$FSM inspect <run> --home .home/<path> --history` — "the agent produced none of its declared outputs (all optional)": Frame (2nd visit) and Section/Write (3rd visit) rewrote identical file text
- ~10:18:00 — read engine packages/fsm.process/src/agents/agents.ts:434-475 — a returned variable counts as produced even if unchanged; a file counts only if its text changed
- FRICTION: rule 1 / code.md say an agent fails when it "writes none of its outputs", but not that a file output rewritten with the same text counts as none. An agent with only optional file outputs that legitimately writes the same text on a revisit (a reviewer's same fix not achievable; an intro that still fits after a changed section) fails the run. Worked around: Write and Frame each return an optional `summary` variable (any returned variable counts), and the writer stand-in keeps earlier revisions (reads its previous draft), as a real writer would.
- 10:18:28 — validate #4 — `$FSM validate processes` — valid, no warnings — logs/05-validate.txt
- 10:18:28 — check.sh #2 — `CHECK_LIMIT=90 check.sh .` — 17/17 PASS, no AMBIGUOUS — logs/06-check.txt
- 10:19:26 — step 5b: paths/real-outline-sendback.json written (requester sends the outline back once) — Write — ok
- ~10:19:30 — check.sh #3 (real agent) — `check.sh . claude real-outline-sendback` — PASS (approved) at 10:21:45; real reviewer drove one fix round on section 2 — logs/07-check-claude.txt, logs/check/summary-claude.txt
- ~10:23:00 — read the real run's files: report.md (2711 words, all parts, no appendix since nothing remained), agent job outputs — `find .home/real-outline-sendback …` — meets outcomes; copied to logs/real-report.md
- FRICTION: check.sh without an agent argument treats the 2nd argument as a path name only if paths/<arg>.json exists; fine, but SKILL.md shows `check.sh <work> claude real-<path>` while testing.md shows `check.sh <work> claude <path>` — used the file name without .json, which worked.
- FRICTION: the skill does not say what to log or how to time entries; I estimated several times after the fact (marked `~`) and corrected two that were ahead of the clock. Not a skill defect, a process slip on my side.
- 10:25:14 — step 6 RESULT.md written — Write — ok

## Totals

- validate attempts: 4 by hand (01 chart-only P1, 02 one A2 warning, 03 valid, 05 valid). check.sh also validated on each of its 3 runs.
- check.sh attempts: 3 (#1 14/17, #2 17/17, #3 real agent 1/1).
- Wall time: 10:10:40 → 10:25:14 (about 15 minutes).
