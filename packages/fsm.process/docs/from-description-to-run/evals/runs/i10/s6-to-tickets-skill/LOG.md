# LOG: eval i10 s6-to-tickets-skill

- 11:38:25 start; `pnpm install` at repo root → done in 5.4s (warnings: fsm-process bin not created for two apps, dist not built; harmless).
- ~11:38:40 read SKILL.md, reference/chart.md, patterns.md, code.md, testing.md, scripts/check.sh, example/ → ok.
- ~11:39:00 read source.md (to-tickets skill) → 5 stages + tracker precondition.
- ~11:39:20 read examples/processes/Summarize (agent + scripted stand-in conventions) → ok.
- 11:39:41 created work folder, .gitignore (.home/), LOG.md → ok.
- 11:40:09 wrote MAPPING.md (rows, done-when, ends, loops, goals) → ok.
- 11:41:27 wrote process.json + process.fsm.json; validate (`node packages/fsm.process/scripts/cli.mjs validate <work>/processes`) → only P1 (no triggers), 8 errors as expected. logs/01-validate-chart.txt
- 11:42:29 wrote fixtures (setup.sh builds repo + tracker from processes/ToTickets/scripted/fake.json; tracker/tracker.sh CLI logging to log.jsonl); tried in a fresh copy under .home/_fixtry → view/create/close work, git repo built.
- ~11:43:00 wrote triggers/to-tickets.ts, handlers/main/to-tickets.ts, prompts/{Gather,Draft,Publish}.md, scripted/to-tickets.ts (imports fake.json).
- ~11:43:20 validate → valid, 2 warnings P9 (Publish stand-in reads ticketList/parent, chart declared tickets/parentIssue). logs/02-validate-code.txt
- 11:43:19 renamed Publish/WriteFiles inputs to ticketList/parent; validate → valid: ToTickets. logs/03-validate-code.txt
- 11:44:03 wrote 14 path files (paths/*.json) → all valid JSON.
- 11:44:03 `CHECK_LIMIT=90 .claude/skills/fsm-process-from-description/scripts/check.sh <work>` → validate ok, build ok, 14/14 PASS, no AMBIGUOUS. logs/04-check.txt (+ logs/check/)
- 11:45:00 read logs/check/gather-failed.txt, revise-check-once.txt → routes as intended (Gather -failed-> end; Draft sendBack after revise).
- 11:45:14 wrote paths/real-github-issue.json (Gather on issue #7, a revise round through Draft, Publish to the fake tracker; checks the tracker log for create/parent/label and no close/edit/comment).
- 11:45:22 start real run: `CHECK_LIMIT=1500 check.sh <work> claude real-github-issue`

## FRICTION (collected while working; times are when noted)

- FRICTION: SKILL.md step 1 says "files it writes into the user's project are output files under the same relative paths", but the source's local tracker writes into the *project* (`.scratch/<slug>/issues/…`), which the run also has as `repo`. The skill is silent on whether those files go into the run's own files or into the repository fake. Did: output files of the run (written by the `WriteFiles` handler, computed paths as code.md says), not committed to `repo`; noted in RESULT.md.
- FRICTION: code.md says P2 reads "a local helper's returns" as events. My check helpers produce many problem sentences; a helper that `return`s strings would be flagged. The skill does not say how to keep a helper's non-event strings out of P2. Did: helpers push sentences into an array and return the array (no string literal returned); validate was clean.
- FRICTION: Two timeouts exist (leaf `"timeout": "30m"` sending `timedOut`, and `agent.timeout` in ms sending `failed`); chart.md and rule 5 together are clear only after reading both. Did: leaf `timeout` on the three agent states, `timedOut` routed to the root end like `failed`; untested (testing.md says so).
- FRICTION: A person's revision and a check's send-back both arrive as "How the previous visit ended"; patterns.md says feedback lives in a variable and the check's reason replaces the reason, but does not say whether a revise should also send a reason (otherwise a stale check reason from an earlier round could reach the next Draft prompt). Did: `Quiz:revise` sends its own reason (`The user asked for changes: …`) so the previous check reason is replaced; check reasons start with `Check:` so the stand-in tells them apart (a fact about the prompt the real agent also reads).
- FRICTION: The source's reference may be "an issue number" while the tracker is local files; the skill gives no shape for a local issue. Did: an issue reference is always read with the tracker CLI (`trackerDir`), a non-issue reference is a path in `repo`. RESULT.md lists it.
- FRICTION: The source names no non-success end; per patterns.md a declined Quiz goes to a new `cancelled` end, a declined tracker form to `unconfigured` (named after the source's own condition). Two different patterns.md bullets apply to the tracker form (the decline rule says "never an end a pattern added, such as unconfigured", the notice rule says its decline "is an end named after the source's own condition (unconfigured)"). Did: followed the notice rule (more specific).
- FRICTION: The Publish check fails at once (posting is an outside effect), so its path keys a stand-in's "tracker refused an issue" on the feature slug; testing.md says a refusal switch belongs in the fake's server side, which a stand-in cannot reach. Did: keyed the stand-in on `featureSlug` (`weekly-digest`), listed as stand-in-only in RESULT.md.
- FRICTION (process, mine): the task asks for a time per LOG entry; several early entries were written in a batch, so their times are approximate (marked `~`).

## Real run and report

- 11:45:40 `CHECK_LIMIT=1500 check.sh <work> claude real-github-issue` → PASS (published), ~4 min; Gather, Draft ×2, Publish ran on the real agent. logs/05-check-real.txt, logs/check/summary-claude.txt
- 11:49:30 read context.md, breakdown.md, posted.md, the tracker's issues.json and log.jsonl, the two Draft job outputs → outcomes met (see RESULT.md); the real agent's first draft already split escaping, so the revise only retitled ticket 3.
- 11:50:20 wrote RESULT.md.

## Totals

- validate attempts: 3 by hand (01 chart: P1 only; 02 code: 2× P9 warnings; 03: valid) + 1 inside each check.sh run (2) = 5.
- check.sh attempts: 2 (scripted all paths: 14/14 PASS first time; real agent real-github-issue: PASS first time).
- wall time: 11:38:25 → 11:50:20 (about 11 minutes).
