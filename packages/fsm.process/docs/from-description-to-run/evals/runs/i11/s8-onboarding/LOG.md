# LOG — eval i11 s8-onboarding

Start: 12:08:13

- 12:08:13 — pnpm install at repo root. `pnpm install` → Done in 5.5s (2 bin-link warnings for unbuilt apps).
- 12:08:30 — read SKILL.md, reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh. `cat …` → read.
- 12:09:00 — read source.md. `cat evals/scenarios/s8-onboarding/source.md` → 6-step onboarding checklist.
- 12:12:11 — checked the real agent CLI. `which claude` → /opt/node22/bin/claude 2.1.348.
- 12:13:00 — step 1: wrote MAPPING.md (stages, items, people, resources, done-when, ends, loops, goals).
- 12:14:00 — step 2: wrote process.json + process.fsm.json for Onboarding, It, Facilities, Payroll.
- 12:14:45 — validate #1. `node packages/fsm.process/scripts/cli.mjs validate <work>/processes` → 2 H1 errors (enum on boolean/integer) + 26 P1. Full: logs/01-validate.txt
- FRICTION: chart.md says asks schemas allow `enum` without saying it is strings-only; validate H1 refuses `enum` on a boolean (`badgeReady: [true]`) and an integer (`rating: [1..5]`). Did instead: dropped badgeReady (confirmation implies the badge), rating uses minimum 1 / maximum 5.
- 12:14:57 — validate #2 after the enum fix. same command → only P1 (no triggers yet). Full: logs/02-validate.txt. (validate accepted `maximum` on an integer, which chart.md does not list.)
- 12:15:30 — step 3: Goals section in MAPPING.md (written with step 1).
- 12:17:00 — step 4: wrote triggers, handlers, prompts/WriteWelcome.md, scripted/onboarding.ts (root) and triggers/handlers of It, Facilities, Payroll.
- 12:17:32 — validate #3. same command → `valid: Facilities, It, Onboarding, Payroll`, no warnings. Full: logs/03-validate.txt
- FRICTION: no way to fake the clock in `run` (no --clock option; code.md only shows a relative window parameter). The source's deadlines are absolute ("three/five working days before the start date"). Did instead: test knobs `testToday` + `testDayMs` — a working day lasts testDayMs from the moment the request is submitted, which the run treats as testToday; without them the real calendar (Mon–Fri, UTC) is used. The real-calendar branch is untested by paths.
- FRICTION: children of a spawning leaf are cancelled when the leaf exits (found in engine source, src/core/engine.ts, not in the skill). Escalation leaves Prepare, so after "move the start date" Prepare re-spawns only the teams that have not confirmed (read from shared/teams/*.json), under `<team>-r<visit>` keys — patterns.md's "spawning the rest in a later round".
- 12:18:29 — step 5: wrote 11 path files (paths/*.json) with a node generator.
- 12:18:32 — check.sh #1 (all paths, scripted). `CHECK_LIMIT=90 .claude/skills/fsm-process-from-description/scripts/check.sh <work>` → 11/11 PASS, no AMBIGUOUS (2m30s). Full: logs/04-check.txt, logs/check/
- 12:21:10 — sanity: re-checked happy's trace against a deliberately wrong expectation. `node scripts/trace.mjs check <neg.json> logs/check/happy.trace.json` → 2 mismatches, exit 1 (checks bite).
- 12:21:18 — step 5b: wrote paths/real-happy.json (happy's answers; checks: end, route, files by format) and ran it with the real agent. `.claude/skills/fsm-process-from-description/scripts/check.sh <work> claude real-happy` → PASS (completed), agent.WriteWelcome.1 played by claude, 20s. Full: logs/05-check-real.txt
- 12:22:30 — read the real welcome.md: every outcome item present (date, 09:00, desk 3.14, Dana Reyes, ## First-week schedule), but the buddy meeting was put on Wednesday; the source says day one. Fixed prompts/WriteWelcome.md (buddy on day one, by name); added "Sam Ortiz" to real-happy's files check.
- FRICTION: the skill tells me to read the real agent's files "against the outcomes", but my outcome for WriteWelcome did not carry "buddy on day one" (a source fact owned by a later step), so the gap only showed by reading the email against the source. Did instead: fixed the prompt only (the trigger does not check the weekday: a soft rule); listed in RESULT.md.
- 12:21:53 — reran the real path after the prompt fix. `check.sh <work> claude real-happy` → PASS (completed); Monday line now names the buddy Sam Ortiz. Full: logs/06-check-real.txt
- 12:22:21 — step 5b: wrote paths/real-revise.json (manager asks to add the Elm Street parking entrance, then approves) and ran it. `check.sh <work> claude real-revise` → PASS (completed); WriteWelcome played twice by claude; revision has "the parking garage entrance is on Elm Street". Full: logs/07-check-real.txt
- 12:22:54 — final check.sh (all scripted paths, after the prompt change). `.claude/skills/fsm-process-from-description/scripts/check.sh <work>` → 11/11 PASS, no AMBIGUOUS. Full: logs/08-check.txt
- 12:25:30 — step 6: wrote RESULT.md.
- FRICTION: patterns.md sends every decline that fits no named end to "the source's end that is not a success". The source's only such end is "cancelled … before day one", so declines after day one (buddy, survey, follow-up) also end `cancelled`, which the source reserves for before day one. Did instead: followed the rule, with a `status` saying which decline; listed in RESULT.md.
- FRICTION: "one decline per place declines lead to" is unclear when the same end is reached from a root form and from a child form (through the child's own event and the join). Did instead: one path for each (offer-withdrawn, team-declined); the other declines listed in RESULT.md.
- FRICTION: check.sh overwrites `logs/check/summary-claude.txt` on every real run, so with two real paths run one at a time only the last stays. Did instead: kept each real run's output in logs/05..07-check-real.txt.
- FRICTION: the skill gives no rule for "the offer is withdrawn at any point" while no form is open (waits). Did instead: declines of open forms → cancelled; during waits, the run's Cancel (engine) — not drawn, not tested; noted in MAPPING.md/RESULT.md.
- 12:26:03 — commit and push.

## Totals

- validate attempts: 3 standalone (01 errors H1, 02 only P1, 03 valid) + 1 inside each check.sh run.
- check.sh attempts: 5 (2 scripted full runs, both 11/11 PASS; 3 real-agent runs: real-happy ×2, real-revise ×1, all PASS).
- Wall time: 12:08:13 → 12:26:03.
