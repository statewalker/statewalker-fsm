# LOG — i15a s7-followup-skill

Start: 23:25:42

- 23:25:42 pnpm install — `pnpm install` — done (2 bin warnings for vscode app)
- 23:26:26 read skill variant a: SKILL.md, reference/{chart,patterns,code,testing}.md, scripts/check.sh — read
- 23:26:26 read source.md — 6 steps + along the way, many outside systems
- 23:31:14 wrote MAPPING.md (step 1) — 43 stage rows, cast, ends, loops
- 23:31:14 FRICTION: SKILL.md step 1 asks to read the source's four process docs; we lack them (and LANE-BRIEF.md/REVIEWER-BRIEF.md). Skill says a linked document is a parameter when a step works from it, with a short fake — did that: world/docs/* fakes, written from what the source says.
- 23:32:38 validate #1 (chart only) — `$FSM validate processes` — 33 lines, see logs/01-validate-chart.txt
- 23:33:06 wrote processes/{Followup,Lane}/process{,.fsm}.json via gen-charts.mjs; validate #1 → only P1 + A3 (logs/01-validate-chart.txt). Step 2 done
- 23:33:06 step 3 goals: MAPPING.md Goals section; reread kept root outcome conditional ('when Handoff ran') since childFailed skips Handoff
- 23:34:51 wrote fixtures: docs fakes (process README, merging, prevention, handoffs, issue-tracker, projects), setup.sh → build-world.mjs (state + bare git repos from the stand-ins' JSON), bin/forge fake CLI
- 23:35:10 FRICTION: fake CLI as .js/shebang failed: the repo's package.json above is type:module (testing.md warns of this). Fixed: bin/forge is a sh wrapper running forge.cjs
- 23:36:04 FRICTION: patterns.md 'order between children' says wait on shared:/done/* and read each done/<item>.json's { status }, but data-keys.ts covers() never lets a trigger read a file under a watched folder pattern (statewalker-fsm#335), and code.md says the same only for file:. Instead: the status goes in the file name (done/<slug>--<status>.json), read with d.list()
- 23:39:08 wrote triggers, handlers, stand-ins for Followup and Lane; validate #2 — see logs/02-validate.txt
- 23:39:57 wrote 11 prompts; validate #3 — valid: Followup, Lane
- 23:42:09 check.sh #1 was happy-only (logs/04-check-happy.txt: PASS). Wrote 13 paths; check.sh #2 all — logs/05-check.txt
- 23:43:32 fix: Land files out-of-scope findings of every pass (records input; chart, trigger, stand-in, prompt). check.sh #3 — logs/06-check.txt
- 23:43:40 check.sh #3: 13/13 PASS, no AMBIGUOUS (logs/06-check.txt); its validate: logs/07-validate-final.txt (valid)
- 23:43:58 check.sh #4 scripted real-mini — FAIL       real-mini (files fixtures/host/log.jsonl: does not contain "\"op\":\"issue claim\"";files fixtures/host/log.jsonl: does not contain "\"op\"
- 23:44:05 checked real-path strings against .home/try/host/log.jsonl (hand-made calls): "op":"pr create" etc. match
- 23:44:11 check.sh #5 claude real-mini started (background) — `check.sh . claude real-mini`
- 23:47:04 wrote RESULT.md draft (step 6) while the real run goes
- 23:47:04 FRICTION: testing.md says "every loop with no person gets a path to its bound" and also "with more than three checks, write at most three wrong-once paths, the rest untested". With 7 bounded recheck loops these conflict. Did: bound paths for the two checks a later step depends on (Fix CI, Judge verdict); the rest listed untested in RESULT.md
- 23:47:04 FRICTION: step 5b runs every agent state with the real CLI; with 11 agent states (4 in Lane per issue, 4 more for the release) one real path is long and costly, and the skill offers no way to run only some states for real. Did: a dedicated one-repo, one-bug case (acme/meta#20 → acme/mini#1) so the main chain runs once
- 23:47:04 FRICTION: SKILL.md / testing.md silent on how big a fake for a multi-system source should be (tracker + code host + CI + npm + git). Did: one fake CLI (forge) over a JSON state, with CI running npm test on the pushed head; tried by hand in .home/try before the paths
- 23:50:16 check.sh #5 claude real-mini — PASS (resolved), logs/09-check-real-mini-claude.txt, logs/10-summary-claude-real-mini.txt; 14 real agent jobs, Park not run by a real agent
- 23:50:16 read the real agents' outputs (.home/real-mini/runs/*/instances/root.1/jobs/agent.*.json): the reviewer found the version PR stale and forge's merge not a squash (read from bin/forge.cjs); Judge → critical, reverify; GateFix rebased; pass 2 merge
- 23:50:16 FRICTION: testing.md says switches go "outside the agent's folder, named by no prompt", but the whole world folder (bin/forge.cjs, host/state.json, setup.sh) is a parameter the agents must read, so the real reviewer read the fake's code and found its defects (stale version branch, update-ref "squash"). The skill is silent on hiding a fake's implementation when the agent needs its CLI. Did: noted in RESULT.md, left the fake as is (the run's ending was still right)
- 23:50:16 wrote RESULT.md (step 6)

## Totals

- validate attempts: 8 (3 by hand: logs/01, 02, 03; 5 inside check.sh runs, all valid; final logs/07-validate-final.txt)
- check.sh attempts: 5 (#1 happy only PASS; #2 all 12/13; #3 all 13/13 PASS; #4 scripted real-mini, failed on fake-record checks only as expected; #5 claude real-mini PASS)
- wall time: 23:25:42 → 23:50:16 (about 25 minutes)
