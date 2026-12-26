# LOG — eval i16 s7-followup-skill

- 00:26:32 start. `pnpm install` at repo root → Done in 12.4s (2 WARN: missing dist bins for vscode app; harmless).
- ~00:26:50 read SKILL.md, reference/{chart,code,testing,people,agents,children,outside,waits,shapes}.md (all branches apply: agent skill, person, lanes per repo, outside systems, waits, along-the-way rules) → ok.
- 00:27:05 created work folder, .gitignore (.home/), logs/ → ok.
- ~00:28:00 copied skill example to scratchpad and ran check.sh on it (toolchain sanity) → 8/8 PASS in 22s.
- ~00:29:00 read examples/processes Triage (ask tool) and Trip (child join) → ok.
- ~00:30:00 `claude -p` smoke test → "ok" (real agent available for step 5b).
- 00:33:59 designed the library (root Followup + child Lane per repository; shared Gate composite) → writing MAPPING.md.
- FRICTION: the source is a coordinator skill whose step 4 ("you run the gate, because lanes have no Agent tool") is a runtime split; agents.md says to model the work, not the split, but shapes.md/children.md give no example of a gate run by the parent for a child's PR. Did: put the Gate composite inside the Lane child (Review = reviewer, Judge = coordinator role), noted as out of scope split.
- FRICTION: the skill's bound rules (every no-person check loop reaches its bound on a path; effect states send back once) multiply with 11 agent states into ~12 bounds; the skill lets bounds share a path only on the same end and route. Did: one lane-bounds path with one repository per lane bound (7 lanes), one path per root bound.
- ~00:37:00 wrote MAPPING.md, Followup and Lane process.json / process.fsm.json.
- 00:38:32 validate #1: `$FSM validate processes` → only P1 and A3 (step 2 done). logs/01-validate.txt
- 00:38:32 step 3 goals: MAPPING key check (check.sh's snippet run by hand) → no key missing.
- 00:44:50 wrote triggers, handlers, stand-ins (+ JSON tables), 11 prompts; validate #2 (only A3 left) logs/02-validate.txt, validate #3 → `valid: Followup, Lane` logs/03-validate.txt. Wrote 13 paths.
- 00:46:17 check.sh #1 (scripted, CHECK_LIMIT=90): `check.sh <work>` → 13/13 PASS, no AMBIGUOUS, no MAPPING lacks (33 s). logs/04-check.txt
- 00:46:17 verified two-lanes forces the lower-layer wait: `fsm inspect <run> --history` shows root.2 entering AwaitLower (…426Z) before root.1 reports (…473Z) → wait is real.
- FRICTION: testing.md asks a path "forcing the wait" (children.md order between children) but no path check can pin timing across children (route only orders steps within the trace); did: checked it by hand with inspect --history and noted it in RESULT.md.
- 00:49:24 built the fake host: fixtures/.server/gh.mjs (issues, PRs, CI = the repo's own `node --test` on the head, squash merge with --match-head-commit, the host's Version Packages PR, the release workflow publishing to the fake registry), .server/npm.mjs (npm view; other npm commands pass to real npm), bin/gh, bin/npm, seed repos acme/demo + acme/root, fake docs under fixtures/project/, setup.sh building state.json, origins/ and docs/projects.md from tracker.json.
- 00:49:24 tried the fake by hand in a fresh copy (.home/faketry): claim comment, -R refused when missing, clone, test-first + fix commits, push, pr create, pr checks (pass), merge refused on a wrong head, merge ok + issue closed via "Fixes #1", Version Packages PR opened, merged, release run success, npm view 1.0.1 → all as expected; the new test fails on the test-only commit (exit 1) and main passes (exit 0).
- FRICTION: the container's global git config has push.negotiate=true, which prints "fatal: expected 'acknowledgments'" on pushes to a local bare origin (harmless); setup.sh pushes with -c push.negotiate=false.
- 00:49:56 wrote paths/real-main.json; dry-run `check.sh <work> scripted real-main` → FAIL only on fake-side checks (state.json MERGED/1.0.1/Progress, progress.md version), as expected for a stand-in dry run. logs/05-check-dryrun-real-main.txt
- FRICTION: a files check on the fake ("Claimed by session") passed in the dry run because the seed already holds another session's claim; outside.md warns of this ("a text the run adds"), fixed to "Claimed by session claude/followup".
- 00:49:56 started `check.sh <work> claude real-main` detached (background), polling logs/check/real-main.txt.
- FRICTION (log): five early entries were timed by hand instead of `date` and were off; corrected and marked `~` (estimated).
- 00:59:22 real run #1 `check.sh <work> claude real-main` → FAIL (ended handedOff, but via root.1/Judge:waitingOnHuman → Park on the version PR; route Publish:released not found). logs/06-check-claude-real-main.txt; job files read: Fix (test-first + fix, PR #3, green), Review found a fail-open on bounds above 2^53 (judged high, in scope, rode along: Land added a BigInt fix with its failing test first) and a release-path mismatch; Judge: merge → check revise ("off the production path") → reproduce → merge → Land merged with --match-head-commit; on the version PR the judge decided Waiting on human: the fake's release.yml did not match its PUBLISHING.md and package.json had no repository field (needed for npm trusted publishing).
- FRICTION: outside.md says the fake must show what the real system shows, but gives no checklist for a release fake; mine missed two things a real reviewer checks (release.yml vs PUBLISHING.md, package.json repository field). Fixed the fake: changesets release.yml, .changeset/config.json, repository + publishConfig in package.json, PUBLISHING.md asking a changeset per fix, the host consuming .changeset/*.md in the Version Packages PR and recording a release run per push; re-tried by hand in .home/faketry → PR, merge, Version PR, publish run, npm 1.0.1 ok.
- 01:00:26 real run #2 started detached: `check.sh <work> claude real-main` → logs/07-check-claude-real-main.txt
- 01:11:32 real run #2 `check.sh <work> claude real-main` → FAIL (ended handedOff, route Publish:released not found): main chain held (claim, test-first fix, gate, merge, out-of-scope issue filed); on the version PR the reviewer reproduced the release path and the judge decided Waiting on human (npm ci without a lockfile, one-line run log, bot identity, Node 22 npm without OIDC login); Park commented, Handoff checkpointed + labelled ready-for-human. logs/07-check-claude-real-main.txt, logs/check/real-main.txt
- FRICTION: agents.md 5b assumes a fake good enough for the real agent to take the main chain, but an adversarial reviewer told by the source to "try to break the release path" will out-test any fake release pipeline; after one fix of the fake I stopped and recorded in RESULT.md where and why the run went another way, Publish listed as untested by a real agent.
- 01:12:17 check.sh #5 (scripted, after the fixture changes): `check.sh <work>` → 13/13 PASS, no AMBIGUOUS, no MAPPING lacks. logs/08-check.txt
- 01:12:46 wrote RESULT.md (paths, fakes, decisions, untested, the real agent).

## Totals

- validate attempts: 8 (3 standalone: logs/01-03; 1 inside each of 5 check.sh runs); last: `valid: Followup, Lane` with no warnings.
- check.sh attempts: 5 (scripted full ×2: 13/13 PASS both; scripted dry run of real-main ×1; claude real-main ×2: ended handedOff, route FAIL at the version PR's gate).
- wall time: 00:26:32 → 01:12:46 (≈ 46 min).
