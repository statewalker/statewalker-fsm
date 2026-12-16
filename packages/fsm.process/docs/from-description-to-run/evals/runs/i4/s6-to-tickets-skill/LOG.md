# LOG: eval i4 s6-to-tickets-skill

Start: 23:27:13

| time | action | command | result |
| --- | --- | --- | --- |
| 23:27:13 | pnpm install at the repo root | `pnpm install` | done in 3.7s; 2 WARN (bins of fsm-process.core not built for apps/*) |
| 23:28:20 | read SKILL.md, reference/chart.md, code.md, patterns.md, testing.md, scripts/check.sh | `cat` | read |
| 23:28:20 | read the source | `cat evals/scenarios/s6-to-tickets-skill/source.md` | the `to-tickets` agent skill, 5 steps |
| 23:28:20 | read examples Summarize, TeamPoll (chart, triggers, handlers, stand-in, prompt) | `cat` | file layout understood |
| 23:29:00 | wrote MAPPING.md (stages, ends, loops, outside resources, goals) | Write | 20 rows, 4 ends, 3 loops, 2 outside resources |
| 23:29:30 | wrote process.json + process.fsm.json (root + 4 composites, 14 leaves) | Write | — |
| 23:30:14 | validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 (14 leaves without trigger): step 2 done |
| 23:31:00 | wrote triggers/to-tickets.ts, handlers/main/to-tickets.ts | Write | 14 triggers, 3 handlers |
| 23:31:30 | wrote fake tracker (fixtures/tracker.sh + tracker.mjs), fixtures/setup.sh, scripted/repo.json + tracker.json; tried setup.sh + tracker.sh in the scratchpad | `sh setup.sh; ./tracker.sh show 12; create; list` | fakes work (repo built and committed, issue 13 created with blocked-by + parent) |
| 23:32:00 | wrote scripted/to-tickets.ts (4 stand-ins) and prompts FetchReference, ExploreCode, DraftSlices, PublishTracker | Write | — |
| 23:32:20 | validate #2 | `$FSM validate processes` → logs/02-validate.txt | `valid: ToTickets`, no warnings: step 4 done |
| 23:32:56 | wrote 16 path files (generated with a node one-off) | node | 16 paths: 10 published, 3 cancelled, 3 failed |
| 23:33:22 | check.sh #1 | `check.sh .` → logs/03-check.txt | 15/16 PASS; wide-refactor FAIL (my path file named the untruncated slug; the handler cuts slugs at 48 chars); 2 AMBIGUOUS (local-plan vs source-empty-once, source-declined vs source-empty-twice) |
| 23:33:31 | fixed wide-refactor's file name in the path; added `visits: {AskSource: 1}` to local-plan and source-declined | sed, node | — |
| 23:33:57 | check.sh #2 | `check.sh .` → logs/04-check.txt | 16/16 PASS, no AMBIGUOUS: step 5 done |
| 23:34:12 | checked the notice is shown on the unconfigured path; checked the claude CLI answers | `grep notice logs/check/unconfigured-explore.txt`; `claude -p "say ok"` | notice shown on root/AskSource; claude answers `ok` |
| 23:34:20 | check.sh with the real agent on issue-to-tracker (background) | `check.sh . claude issue-to-tracker` → logs/05-check-claude.txt | (below) |
| 23:34:50 | drafted RESULT.md | Write | — |
| 23:35:47 | real-agent run ended | (same) → logs/05-check-claude.txt, logs/check/issue-to-tracker.txt | ended `published`, same route as the stand-in; check.sh FAIL only on 2 stand-in-pinned `vars` (published: 6 tickets vs 3; parentIssue: number 12 vs "12") |
| 23:35:50 | read what the real agent wrote: reference.md, exploration.md, breakdown.md, the fake tracker's issues.json and changes.log | cat, node | outcomes met: issues 13–18 blockers first, native links, sub-issues of 12, labelled; parent untouched (no changes.log) |
| 23:36:00 | completed RESULT.md (real agent, runs, fakes, 10 ambiguities) | python edit | — |
| 23:36:21 | wrote FRICTION and totals; commit + push | git | (below) |

## FRICTION

- FRICTION: `check.sh <work> claude <path>` (a one-path run) overwrites `logs/check/summary.txt`, the file step 6 says to copy into RESULT.md; after step 5b it no longer holds the full scripted run. Did: kept the full output in `logs/04-check.txt` (task log) and quoted that in RESULT.md.
- FRICTION: the real-agent path (step 5b) reuses a scripted path whose `vars` checks pin the stand-in's values, so check.sh prints FAIL although the run ended as expected; testing.md says to judge by the end and the files, but not whether to keep a separate path for the real agent or drop stand-in-specific checks. Did: ran `issue-to-tracker` as is, accepted the end `published`, read the files, recorded the two mismatches in RESULT.md.
- FRICTION: a stand-in cannot see whether an outside resource exists (the repo folder, the tracker command): testing.md says it reads only the inputs or a JSON copy of the fake. So the "repo missing" and "tracker down" failures had to be steered by the parameter's *name* (`no-such-repo`, a command not named `tracker.sh`), which a real agent would not look at. Did: that, and said so in the stand-in's header comment.
- FRICTION: timeouts: chart.md lists `timeout` both in `agent: { tools, model, timeout }` and as a leaf `timeout`, and rule 5 asks for a timeout routed `timedOut` on a looping agent state, but nothing says which one sends `timedOut`, nor how to shorten a leaf timeout for a test (the params knob in patterns.md is for clock triggers only). Did: read src/definitions/timers.ts and src/core/instance.ts, used the leaf `"timeout": "20m"`, routed `timedOut` to an end, left that end untested (RESULT.md says so).
- FRICTION: chart outputs carry no type, and the skill says nothing on typing agent output variables; the prompt's "digits only" gave a number from the real agent and a string from the stand-in (`parentIssue`). Did: noted it in RESULT.md; harmless here.
- FRICTION (minor): SKILL.md's path-file line lists the checks `route`, `visits`, `children`, `files` but not `vars`, which testing.md documents and which was needed to tell paths apart. Did: used `vars` per testing.md.
- FRICTION (minor): `pnpm install` warns that apps/* cannot link the `fsm-process` bin (fsm-process.core's dist not built). Did: nothing; the skill uses `scripts/cli.mjs`, which worked.

## Totals

- validate attempts: 2 by hand (logs/01, logs/02) (+3 inside check.sh)
- check.sh attempts: 3 (2 scripted: 15/16 then 16/16; 1 real agent: ended published)
- paths: 16/16 PASS (scripted)
- wall time: 23:27:13 → 23:36:21 (9 min)
