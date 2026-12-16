# LOG eval i11 s7-followup-skill

Start: 12:08:16

- 12:08:16 Read SKILL.md; `cat .claude/skills/fsm-process-from-description/SKILL.md` → read, points to reference/*.md
- 12:08:40 `pnpm install` → Done in 5.1s (2 WARN bins missing for apps/*, harmless)
- 12:08:40 Read source.md and reference/chart.md, patterns.md, code.md, testing.md → read
- 12:11:51 Read engine examples Trip, Summarize, TeamPoll, check.sh, example/Talk; `cat examples/processes/{Trip,Summarize,TeamPoll}/...` → API shapes understood; claude CLI 2.1.348 present
- FRICTION: the skill says "Read the source once, whole" but the source (an agent skill) links four process docs and two briefs (LANE-BRIEF.md, REVIEWER-BRIEF.md) that do not exist here. Did: made them start parameters with short fakes under fixtures/docs (SKILL.md step 1 allows this).
- FRICTION: the source's step 4 gate is run by the coordinator only "because lanes have no Agent tool" (a runtime split). patterns.md "Out of scope" says model the work, not the split, yet "A person's question inside a child … follow the source: worker hands back, coordinator asks". Did: the gate runs inside each Lane child (a shared Gate composite), noted in MAPPING.
- FRICTION: "Order the repositories by layer so lower layers merge and release first" vs "start one lane per repository, all at once". Did: lanes run in parallel up to the gated version PR; the merge+publish of each version PR runs at the root, one repository after another in layer order (Publish loop).
- 12:13:12 Wrote MAPPING.md (53 rows, ends, loops, people, goals); `Write MAPPING.md` → done
- 12:14:27 Wrote gen-charts.mjs, generated Followup + Lane charts; validate #1; `node gen-charts.mjs && $FSM validate processes > logs/01-validate.txt` → only P1 errors (22 leaves without trigger): step 2 done
- 12:16:20 Wrote the fake's source scripted/world.json (copied into both processes) and Lane/scripted/judgments.json; `cat > …` → 22 issues, 14 root tickets, 6 repos
- 12:18:30 Wrote Followup triggers/handlers/stand-ins and Lane triggers/handlers; `Write …` → next: Lane stand-ins, prompts
- 12:19:41 Wrote Lane stand-ins (scripted/lane.ts) and 12 prompts; `Write …` → done
- 12:19:59 validate #2 after code; `$FSM validate processes > logs/02-validate.txt` → valid: Followup, Lane (no warnings): step 4 done
- 12:21:06 check.sh run #1 (one path); `CHECK_LIMIT=90 check.sh . list-all-merged > logs/03-check-list-all-merged.txt` → FAIL: visits of child states need root.N/ prefix (path's fault)
- FRICTION: testing.md says visits count 'how many times the root entered a state at any depth'; in fact a child's states are counted only under 'root.N/<State>'. Did: prefixed child states.
- 12:23:12 check.sh run #2 (all 16 paths); `CHECK_LIMIT=90 check.sh . > logs/04-check-all.txt` → 12 PASS, 4 FAIL: 3 path-check mistakes (review.md overwritten by the version PR's review; visit counts; child form key is root.N/<ask>), 1 stand-in bug (/missing/ matched the home 'trust-missing')
- 12:23:12 check.sh run #3 (all 16 paths) after fixing paths + Collect stand-in key; `CHECK_LIMIT=90 check.sh . > logs/05-check-all.txt` → 16/16 PASS, no AMBIGUOUS: step 5 done
- FRICTION: testing.md's form key for a child is '<instance>/<ask id>' (forms) but answers use '<instance>/<State>/<ask id>': two spellings for the same form; I first used the answers' spelling in forms. Did: root.2/branch#2.
- FRICTION: code.md's recipe for a 'missing resource' failed path keys the stand-in on 'a path's spelling'; the home folder of a path named trust-missing also contains 'missing', so a regex /missing/ failed an unrelated path. Did: anchor on the last segment (/\/missing\/?$/). The skill could say to anchor it.
- 12:24:31 Built the real fakes (make-repos.sh: bare acme/core origin; bin/host, bin/tracker, bin/npm-view; .server/registry.json) and ran their whole flow once on a fresh copy; `setup.sh + host pr-create/checks/merge/version-pr/job-status + npm-view` → after 2 fixes (empty .changeset not committed; node --test test/ needs a glob): green, merged, published @acme/core@1.2.1
- 12:25:57 check.sh run #4 (all 16 scripted paths, fakes now built by setup.sh); `CHECK_LIMIT=120 check.sh . > logs/06-check-all.txt` → 16/16 PASS in 1m04s
- 12:25:57 Wrote paths/real-fix-then-merge.json; started the real agent run in background; `CHECK_LIMIT=3600 check.sh . claude real-fix-then-merge > logs/07-check-real.txt` → running
- FRICTION: testing.md `files` checks read a file as it is at the end of the run; a state visited again (the Gate's Review for the version PR) overwrites the earlier visit's file, so a check on the issue's review.md failed. The skill is silent on it. Did: check the issue's result in the later file that keeps it (posted.md's gate line) instead.
- FRICTION: the skill's check rules multiply paths: every agent check must either send back (a bounded loop, which then needs a wrong-once path and a bound path) or fail at once, and every PR-handling agent here has a check (12 agent states). With "more than three agent checks, write wrong-once paths first for … and list the rest" I kept send-back loops only for Collect and Judge (both no outside effect) and made the other ten checks fail at once, listed untested in RESULT.md. DraftHandoff has no outside effect, so by the letter it should send back; I chose fail-at-once to avoid a third untested loop.
- FRICTION: the source's "CI flakes: re-run only the failed jobs" is a retry inside the agent, while patterns.md says a check on a step with an outside effect fails at once. Did: Fix returns ci red only after re-running; red → Park (Waiting on human) at once, no loop.
- FRICTION: the skill has no guidance for a source whose actor split is "coordinator vs lane" with the coordinator also merging/publishing; deciding where the release runs (lane vs root) took a design choice (root, layer order) the skill does not cover.
- 12:28:40 Drafted RESULT.md while the real run proceeds; `Write RESULT.md` → real section pending
- 12:33:20 check.sh run #5: real agent (claude) on real-fix-then-merge; `CHECK_LIMIT=3600 check.sh . claude real-fix-then-merge > logs/07-check-real.txt` → PASS (done), 13 agent visits by claude; not run by a real agent: Park
- 12:33:20 Read the real agents' outputs (job files, progress.md, report.md, posted.md, tracker/host logs); `node -e … agent.*.json; cat …` → outcomes met; reviewer put fail-open note in review.md not findings, judge raised it to F1 high and fixed it
- 12:33:41 Wrote RESULT.md real-agent section and run counts; `edit RESULT.md` → done: step 6

## Totals

- validate attempts: 2 standalone (logs/01-validate.txt: P1 only; logs/02-validate.txt: valid, no warnings), plus one inside each of the 5 check.sh runs.
- check.sh attempts: 5 (logs/03: 1 path FAIL on a path check; logs/04: 12/16; logs/05: 16/16; logs/06: 16/16 with the real fakes; logs/07: real agent 1/1 PASS).
- Scripted paths: 16/16 PASS, no AMBIGUOUS. Real path: 1/1 PASS (done).
- Wall time: 12:08:16 → 12:33:41.
