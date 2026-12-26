# LOG — eval i15c s7-followup-skill (skill variant c)

Start: 23:29:12

- 23:29:12 — pnpm install at repo root. `pnpm install` → Done in 13.1s (warnings: two vscode bins not built, irrelevant).
- 23:29:20 — read `.claude/skill-variants/c/SKILL.md`. `cat SKILL.md` → 6 steps, 6 engine rules.
- 23:29:20 — read source `scenarios/s7-followup-skill/source.md`. `cat source.md` → agent skill "Follow-up": 6 steps + "Along the way".
- 23:29:50 — read reference/chart.md, patterns.md, code.md, testing.md. `cat` → read whole.
- 23:30:40 — read example/ (Talk, Programme, Notes, paths, fixtures/setup.sh), trace.mjs header, check.sh. `cat` → shapes understood.
- 23:31:10 — created work folder with `.gitignore` (`.home/`) and `logs/`. `mkdir -p logs; echo .home/ > .gitignore` → ok.
- 23:31:50 — checked tools: `which claude` → /opt/node22/bin/claude 2.1.358 (real agent available).
(times of the reading entries are approximate: written at 23:32:05 from memory)
- 23:35:23 — wrote MAPPING.md (step 1): parameters, stages, along-the-way rows, required contents, done-when, ends, loops, Cast, Goals. `Write MAPPING.md` → done.
- FRICTION: the source is an agent skill orchestrating subagents; SKILL.md says "who starts helpers is out of scope" (patterns.md) but not where states of a helper the coordinator runs (the gate, run by "you" for a lane's PR) belong. Decided: the gate's states sit inside the `Lane` child with role `coordinator`/`reviewer`, since the gate is per PR and the lane waits for it.
- FRICTION: linked documents (`docs/process/*.md`, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md`) are absent; SKILL.md says "a parameter when a step works from it (with a short fake)". Decided one parameter `docsDir` with all of them as short fakes.
- 23:36:30 — wrote processes/Followup and processes/Lane process.json + process.fsm.json (step 2).
- 23:37:20 — validate #1 (chart). `$FSM validate processes` → only P1 and A3 (27 lines); logs/01-validate-chart.txt.
- 23:37:20 — step 3 goals reread: outcome of root covers allSetAside/declined/checkFailed/failed routes; renamed AskBranch note → branchNote, Handoff note → notePath (one variable name per meaning). No other change.
- 23:40:00 — wrote Followup triggers, handlers, prompts (Collect, Prepare, Handoff), scripted/followup.json (fake source) + stand-ins; Lane triggers + Report handler (step 4).
- 23:40:38 — validate #2. `$FSM validate processes` → P2 ×8: a trigger returning `failed` must declare it. logs/02-validate.txt (first run overwritten, see below).
- FRICTION: chart.md says "a trigger returning one [engine event] declares it too (no clash)" — I read "declares" as automatic; P2 says the leaf must declare it in `events`. Added `failed` to the 8 leaves' events.
- 23:40:44 — validate #3. `$FSM validate processes` → only A3 (Lane prompts missing). logs/02-validate.txt.
- 23:42:53 — wrote Lane prompts (7), scripted/lane.json + lane.ts stand-ins; validate #4. `$FSM validate processes` → `valid: Followup, Lane`, no warnings. logs/03-validate.txt.
- 23:44:50 — wrote fixtures: docs/ (short fakes of the 4 process docs, projects.md, handoffs.md, LANE-BRIEF.md, REVIEWER-BRIEF.md), setup.sh + lib/build.cjs (tracker, registry, bare origins from the stand-ins' JSON), bin/gh + lib/gh.cjs (issues, PRs, CI = node --test on the head, squash merge, release bot, publish job), bin/npm + lib/npm.cjs.
- 23:45:16 — smoke-tested the fakes by hand in the scratchpad: clone, fix, push, `gh pr create`, `gh pr checks` (pass), `gh pr merge --match-head-commit`, version PR opened, merged, publish run success, `npm view @acme/core version` → 1.4.0; `npm view @acme/cli` → E404. OK.
- 23:45:24 — wrote 10 scripted paths (paths/*.json).
- 23:45:58 — check.sh #1. `CHECK_LIMIT=90 check.sh .` → 5 PASS, 5 FAIL (my files checks "!\n## …"). logs/04-check.txt.
- FRICTION: testing.md "anchor a heading on its line (`"!\n# Why"`, also matching the first line …)" puts the negation `!` inside the anchoring example; I copied it as the anchor and got "contains" failures. The `!` is negation, the anchor is `\n`. Fixed the paths to "\n## …".
- 23:46:54 — check.sh #2. `CHECK_LIMIT=90 check.sh .` → 10/10 PASS, no AMBIGUOUS. logs/05-check.txt.
- 23:47:21 — wrote paths/real-refresh.json; dry-run `check.sh . scripted real-refresh` → FAIL only on fake-log checks (stand-ins do not touch fakes, as expected); checked those strings against the smoke world's log (all found); dropped "Claimed by" (present in every world: web#6's claim). logs/06-check-real-dry.txt.
- 23:47:40 — check.sh #4 (real agent) started: `check.sh . claude real-refresh` (background).
- 23:51:47 — check.sh #4 (real) ended: `check.sh . claude real-refresh` → FAIL (expected handedOff, got childFailed). logs/07-check-real.txt, full run log logs/07-real-refresh-run1.txt. Route: Collect, Prepare, Fix (PR #32, CI green, filed acme/core#33), Review (3 findings, low/medium), Judge merge, Apply merged; VersionPr (#34), Review found high findings in the fake's ci.yml publish job (no checkout/changesets, permissions), Judge: merge after fixes; Publish (coordinator) refused to merge a head without the fixes → reason "gateFixesMissing" → check failed → Lane failed → childFailed.
- FRICTION: my chart had no state making the gate's fixes on the version pull request: "merge after a fix" was routable for issues (Apply) but for the release `Route` went straight to `Publish`. SKILL.md step 3 ("each action the source assigns … naming state and role") did not catch it because the source assigns "the lane makes the fix" only implicitly ("Send the verdict to the lane"); the stand-ins mirrored my reading (no release findings), as the skill warns. Fix: new lane leaf `ReleaseFix` between `Route` and `Publish` when the verdict lists fixes.
- 23:54:00 — fixed the earliest wrong artefact: MAPPING.md row + Cast; Lane chart: `Route` → `releaseFix` → new leaf `ReleaseFix` (lane agent) → `Publish`; trigger, prompt, stand-in; lane.json `releaseReviews` for acme/auth (a high finding on its version PR) so a scripted path goes through it; Publish prompt names the head after the fixes.
- 23:54:20 — made the fake more faithful after reading the real run: ci.yml now has checkout/setup-node/a release job/an OIDC publish job, PUBLISHING.md names `--file ci.yml` (the real Publish agent spotted the old `publish.yml` mismatch) and says no changeset files are needed. Stand-in and auth path follow (`--file ci.yml`).
- FRICTION: testing.md says a fake "shows only what the real system shows", but nothing says how complete a fake repository's own files must be; a real reviewer reviews them (my thin ci.yml gave three real findings on the version PR). Worked around by writing a plausible ci.yml.
- 23:55:23 — validate #5. `$FSM validate processes` → valid, no warnings. logs/08-validate.txt.
- 23:55:23 — check.sh #5. `CHECK_LIMIT=90 check.sh .` → 10/10 PASS, no AMBIGUOUS. logs/09-check.txt.
- 23:55:23 — check.sh #6 (real agent, rerun after changing code it went through) started: `check.sh . claude real-refresh`.
- 23:58:59 — check.sh #6 (real) ended. `check.sh . claude real-refresh` → PASS (handedOff); logs/10-check-real.txt, logs/check/real-refresh.txt. Refix and ReleaseFix not run by a real agent.
- 23:59:30 — read the real agents' outputs (job files) and the fake's state/log: claim, PR #32, record, merge with expected head, issue closed, version PR #33 merged, npm view 1.4.0, Progress comment, no label. Judge let an out-of-scope fail-open finding (expiry check) ride along as d/high instead of filing it.
- 00:00:33 — wrote RESULT.md (step 6).
- NOTE: times of entries written by hand (not by `date`) were corrected afterwards from the log files' mtimes; the reading entries at the top are approximate.
- FRICTION: the source's two rules collide ("problems outside an issue's scope … never ride along" vs "cheap fail-open fixes ride along in the same pull request"); SKILL.md has no rule for ordering conflicting source rules. Left to the Judge prompt (both rules quoted); the real judge chose ride-along; recorded in RESULT.md.
- FRICTION: SKILL.md rule 5 routes a failed child to the run's end with no domain states, so a failed lane ends the run without the source's hand-off checkpoint; the source's "Hand off" would still apply in practice. Followed the skill; listed in RESULT.md.

## Totals

- validate attempts: 5 standalone (logs/01, 02 ×2, 03, 08) — plus one inside each check.sh run.
- check.sh attempts: 6 (scripted all paths ×3: 5/10, 10/10, 10/10; real-path dry-run ×1; real agent ×2: FAIL childFailed, PASS).
- Paths: 10/10 scripted PASS, real-refresh PASS.
- Wall time: 23:29:12 → 00:00:33 (about 31 minutes).
