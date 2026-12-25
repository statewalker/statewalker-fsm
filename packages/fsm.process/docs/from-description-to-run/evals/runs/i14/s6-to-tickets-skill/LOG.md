# LOG — eval i14 s6-to-tickets-skill

Start: 07:59:56

- 07:59:56 Read SKILL.md. `cat .claude/skills/fsm-process-from-description/SKILL.md` → 6 steps, 6 engine rules.
- 08:00:16 pnpm install at repo root. `pnpm install` → done in 14.6s (2 WARN: vscode app bins missing, unrelated).
- 08:00:16 Read source.md. `cat …/scenarios/s6-to-tickets-skill/source.md` → agent skill "to-tickets", 5 stages.
- 08:01 Read reference/chart.md, patterns.md, code.md, testing.md, example/, examples/processes/Summarize. → formats understood.
- 08:02 Created work folder, .gitignore (.home/), logs/. `mkdir -p logs; echo .home/ > .gitignore` → ok.
- 08:02:17 Checked real agent CLI. `which claude` → /opt/node22/bin/claude 2.1.358.
- 08:03 Wrote MAPPING.md (stages, ends, loops, cast, goals) and process.json. → step 1 done.
- 08:04 Wrote process.fsm.json (10 leaves, flat chart).
- 08:04:35 validate #1. `$FSM validate processes` → 10× P1 (no triggers yet) + 4× A3 (agent block without prompt). logs/01-validate.txt
- FRICTION: SKILL step 2 says done when validate reports "only P1 errors", and step 4 says "validate does not check it [the prompt]; check.sh stops on MISSING PROMPT". The validator does report A3 (agent block with no prompt). Did instead: accepted P1+A3 as the step-2 done state, prompts come in step 4.
- 08:05 Step 3 (goals): re-read descriptions/outcomes/events against MAPPING Goals; no change.
- 08:05 Wrote triggers/to-tickets.ts and handlers/main/to-tickets.ts. Renamed the Draft trigger's accepted slug to `slug` (A2: featureSlug is the agent's output).
- 08:07 Wrote fake: scripted/fake.json (repo, 3 trackers, server switch), fixtures/setup.sh, fixtures/bin/tracker(+.cjs). Tried it in a fresh copy (.home/_fake): info, view, create with parent, block, plain tracker refuses block, rejecting refuses 2nd create → all as intended.
- 08:06 Wrote prompts Gather, Explore, Draft, PublishIssues; scripted/to-tickets.ts stand-ins (tables keyed by context/feedback/tracker case).
- 08:07:11 validate #2. `$FSM validate processes` → `valid: ToTickets`, no warnings. logs/02-validate.txt
- 08:07 Wrote 10 path files (local-explore, issues-native, issues-plain-wide, ask-tracker-revise, unconfigured, cancelled, draft-wrong-once, draft-check-failed, publish-refused, reference-missing). Fixed a self-contradicting `!publish.md` check in issues-plain-wide before running.
- 08:08:17 check.sh #1 (scripted, all paths). `CHECK_LIMIT=90 check.sh .` → 10/10 PASS, no AMBIGUOUS. logs/03-check.txt
- 08:08 Wrote paths/real-issues-native.json (Gather→Explore→Draft→Quiz→PublishIssues on the native tracker, parent #7; checks the fake's log, forbids close/edit/comment on #7).
- 08:08:39 check.sh #2 (scripted, real-issues-native). `check.sh . scripted real-issues-native` → FAIL only on fixtures/…/log.jsonl checks (stand-in does not touch the fake), as testing.md expects; the strings match the hand-made calls tried at 08:07. logs/04-check-real-scripted.txt
- 08:08:51 check.sh #3 (claude, real-issues-native). `check.sh . claude real-issues-native` (background) → PASS (published) at ~08:12:50; 4 agent states run by claude. logs/05-check-real-claude.txt, logs/check/summary-claude-real-issues-native.txt
- 08:13 Read the real agent's files: context.md has issue #7 and ana's comment; exploration.md has the 4 sections; breakdown.md 4 tickets (formatter prefactor; Invoice data fields; CSV download; status filter); tracker log: 4 creates with label + parent 7, 3 native blocks, only `view` on #7, no close/edit/comment; bodies omit "Blocked by" (native edges). Deviations noted in RESULT.md.
- FRICTION: the real agent's ticket 2 ("Give Invoice a currency, an issue date and a billing period") is a horizontal data-model slice, kind not checkable: the vertical-slice rules are prompt-only (no trigger can judge them honestly) and the stand-ins mirror my reading, so no path exercises this. Did instead: listed it in RESULT.md as untested by any check.
- FRICTION: SKILL/testing.md say a scripted run of the real path may fail "only checks of what the real agent does to the fakes" but give no command to see the expected-failure list cleanly; check.sh reports it as FAIL with exit 1. Did instead: logged it as the expected FAIL and read the mismatch lines.
- FRICTION: patterns.md "Declines" for a skill with only one (success) end sends the Quiz decline to a new `cancelled` end, but the "Notice" pattern sends the tracker-form decline to an end "named after the source's condition"; the source names no condition word. Did instead: named it `unconfigured`, recorded in RESULT.md.
- FRICTION: "Work the frontier" in the source's publish step is unclear (publishing order vs. implementing afterwards); the skill has no pattern for an instruction about post-process work order inside a step. Did instead: read it as the publishing order (dependency order) and the rest as out of scope.
- 08:13:34 Wrote RESULT.md.
- 08:13:43 Commit and push of the work folder.

## Totals

- validate attempts: 2 (plus the validate inside each check.sh run)
- check.sh attempts: 3 (scripted all: 10/10 PASS; scripted real path: expected fake-only FAIL; claude real path: PASS)
- wall time: 07:59:56 → 08:13:43 (about 14 minutes)
