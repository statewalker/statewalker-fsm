# LOG — eval i4 s7-followup-skill

Start: 23:27:14

- 23:27:14 — installed deps. `pnpm install` → Done in 3.3s (warnings: fsm-process bin missing in two apps, dist not built).
- 23:27:30 — read skill SKILL.md, reference/{chart,patterns,code,testing}.md, scripts/check.sh. → ok.
- 23:27:40 — read source `evals/scenarios/s7-followup-skill/source.md` once, whole. → an orchestrator skill: collect, prepare, lanes per repo, gate per PR, release, hand off.
- 23:29:35 — looked at examples TeamPoll, Summarize for file conventions. → ok.
- 23:29:35 — created work folder, `.gitignore` (`.home/`), LOG.md.
- ~23:31 (not stamped with date at the time) — wrote MAPPING.md (42 rows, ends, loops, declines, outside resources, Goals). → ok.
- ~23:32 (not stamped with date at the time) — wrote processes/{Followup,Lane}/process.json and process.fsm.json. → ok.
- 23:32:47 — validate attempt 1. `$FSM validate processes` → only P1 errors (20 leaves without trigger), as step 2 expects. Full output: logs/01-validate.txt.
- FRICTION: the source has two orchestrator roles ("you" run the gate, a lane works issues) and a gate run "for every pull request" including the version PR. The skill's patterns have no "the same composite reused for two kinds of item" shape and chart.md forbids a key repeating at another depth; I kept ONE Gate composite in Lane and routed after it on a variable (`AfterGate` on `prKind`), rather than a separate Gate process.
- FRICTION: source step 3 "split a lane of more than about seven issues into sequential batches … the last batch owns the release" is about an agent's context window; the skill says nothing on source sentences that only exist because of the source runtime's limits. I marked it "(engine) not modelled" in MAPPING.md: each Fix visit is a fresh agent with one issue.
- ~23:33 — wrote fixtures (setup.sh, docs/ and briefs/ stubs) and processes/Followup/scripted/tracker.json (the tracker fake's source).
- ~23:34 — wrote code: Followup triggers/handlers/stand-ins/prompts; Lane triggers/handlers/stand-ins/prompts.
- 23:35:12 — validate attempt 2. `$FSM validate processes` → `valid: Followup, Lane`, no warnings. Full output: logs/02-validate.txt.
- FRICTION: code.md's Ctx type has no `variables` write for a trigger-less reset; NextIssue had to reset `currentPr` (assign "") so that a Fix failure on a later issue does not hand Hold the previous issue's PR and verdict. The skill's "stamp" guidance covers triggers, not stale *inputs* an agent state reads after a `failed` exit.
- 23:35:42 — wrote 15 path files in paths/ (every end, each loop, each decline, failures per place they lead to). → ok.
- ~23:36 (time not stamped with date) — check.sh attempt 1. `check.sh <work>` → 14 PASS, 1 FAIL (fix-failed: my path expected a release after the hold; the chart correctly stops the lane, as the source says "The lane then stops for that repository"). Full output: logs/03-check.txt.
- 23:36:17 — fixed paths/fix-failed.json (route: Remaining:none, !VersionPr, Report:held). → the earliest wrong artefact was the path, not the chart.
- 23:36:55 — check.sh attempt 2. `check.sh <work>` → 15/15 PASS, no AMBIGUOUS. Full output: logs/04-check.txt (and logs/check/).
- 23:37:00 — started real-agent run in background: `CHECK_LIMIT=2700 check.sh <work> claude critical-reverify`.
- 23:37:42 — checkpoint commit and push of the work folder while the real-agent run continues (a Stop hook asked for it).
- 00:16:44 — the container restarted; the real-agent run was lost while at root.1/Review pass 1 (Scope, Collect, Prepare, Fix done by claude). Partial log kept: logs/05-run-claude-critical-reverify-lost.txt.
- FRICTION: a real-agent path runs ~14 agent states one after another (Collect … Handoff) with no resume after a container restart; check.sh offers no way to resume a run, so the whole path starts over.
- 00:16:44 — restarted the real-agent run in background: `CHECK_LIMIT=2700 check.sh <work> claude critical-reverify`.
- 01:02:59 — real-agent run 2 ended NOT ENDED after 2700s. Full output: logs/06-run-claude-critical-reverify.txt; inspect --history: logs/07-inspect-critical-reverify-claude.txt. Scope, Collect, Prepare, Fix went as the stand-ins; Review (real) finished at 00:18:17 with `review = { pr: acme/core#pr-15, pass: 1, findings: [] }` AND `passes: 1`; the Review trigger waited for `review.pass === passes + 1` (= 2) and never fired.
- FRICTION: code.md says a variable a trigger assigns must be declared as an output of its state; for an agent state that same declaration tells the real agent to return it (the prompt lists it under Outputs). My trigger used `passes` (which it assigns) as its stamp; the real agent returned `passes` itself and the stamp never matched. The stand-ins never return such a variable, so check.sh cannot catch this. The skill says nothing about trigger-assigned outputs on agent states. Workaround: Review's trigger now takes its expected pass from ApplyFix's `fix.pass` (1 when no fix on this PR), not from `passes`.
- 01:02:59 — edited processes/Lane/triggers/lane.ts (Review trigger stamp).
- 01:03:42 — same flaw in Merge and Hold (they assign `done`, an output the real agent may return; Hold's trigger refused to fire when `done` already held its entry). Edited both to replace the entry for the ref instead.
- 01:03:28 — validate attempt 3 → valid, no warnings (logs/08-validate.txt); check.sh attempt 3 → 15/15 PASS, no AMBIGUOUS (logs/09-check.txt).
- 01:04:11 — validate attempt 4 → valid (logs/10-validate.txt); check.sh attempt 4 → 15/15 PASS, no AMBIGUOUS (logs/11-check.txt, summary copy logs/11-check-summary-scripted.txt).
- 01:04:19 — started real-agent run 3 in background: `CHECK_LIMIT=2700 check.sh <work> claude critical-reverify`.
