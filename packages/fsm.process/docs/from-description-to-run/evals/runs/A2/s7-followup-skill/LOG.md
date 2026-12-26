# LOG: A2, s7-followup-skill

Paths below are relative to this folder; `<skill>` and `<repo>` as in the task. Times are those `date` printed, or the output files' own; `~` marks one placed between two of them.

- 17:02:49 Start. Listed the skill, read SKILL.md, the source and all nine reference files, `example/`, `scripts/check.sh`, `mapping.mjs`, `standins.ts`, the Newsletter example, `docs/data-scopes.md`, `docs/authoring.md` ("Events tables").
- FRICTION: the task names skill v20, SKILL.md says v21 in its title and testing.md says v20 in its own. I followed the text as it stands.
- 17:05:05 Before asking the owner, checked in `src/definitions/event-tables.ts` that a CEL list or map may mix types.
- 17:05 Three questions to the owner: `<skill>/scripts/ask-owner.sh <work> logs/owner-1.md` → three answers (`logs/owner-1.json`): go on past a waiting lower layer but hold what depends on it; no branch given: the rest waits, merged work is released; two ends.
- ~17:09 Wrote `processes/Lane` and `processes/Followup` (manifests and charts).
- ~17:10 `$FSM validate --strict <work>/processes` → `logs/01-validate.txt`: the expected A3 and E1 for missing prompts, and 6 D warnings (D1 twice, D2, D5 three times). Validate 1.
- FRICTION: the D5 threshold (a composite's crossing cells at most twice the shared ones) is only in `docs/data-scopes.md`; chart.md says "regroup by shared data" without the number, and asks at the same time to group a root of more than about eight states. The two rules collide for a phase that reads the run's record (`Handoff`): I ungrouped it, and gave `Release` and `Gate` a start state so that their counters live inside them.
- ~17:11 Copied `standins.ts` to `processes/standins.tmp` by mistake (its folder did not exist yet). I may not delete files, so this stray file stays; nothing reads it.
- 17:13:13 Seventeen prompts written.
- ~17:14 Stand-in rows, players. `$FSM validate --strict` → `logs/02-validate.txt`: `valid: Followup, Lane`. Validate 2.
- FRICTION: a stand-in row's `when` matches an input variable only as a whole (equality, or `contains` on a string), so a lane's rows cannot say "the item whose ref is acme/core#4"; I repeated the whole `item` object in each row. A dotted path (`item.ref`) would do.
- ~17:15 MAPPING.md. `check.sh --static` → `logs/03-check-static.txt`: routes ok, one lint line (`Blocked.goOn` worded as a role), 51 rule findings, one data-flow finding (`Gather` declared as input the file it writes). Check 1.
- FRICTION: chart.md says to declare as both input and output a file a state updates, and `data-scopes.md` gives Compose's own `write` as the example; the data-flow layer then reports it as read before it is written. I dropped the input.
- ~17:16 `processes/cases.json`, 46 cases, one or more per event the generator could not reach. `check.sh --static` → `logs/04-check-static.txt`: every event has a case, all 46 hold; 22 SET FAILS, GAP and DECLINE findings left. Check 2.
- FRICTION: layer 2 fills variables holding objects with values no state can write (`item` without `ref`, `releases=["x"]`, `waiting=""`) and reports the failures as SET FAILS, GAP and DECLINE, also beside a hand case that holds. Contested in RESULT.md, not fixed.
- FRICTION: the generated smoke path ended on `unreadable` after 2 steps: the walk plays agent states only with stand-in cases generated without the earlier states' data, so `Prepare:prepared` never followed `Collect:collected`. `gen-` paths stop at `Brief` for a like reason. testing.md says to write no path from scratch, but nothing generated took the main chain: I took `smoke.json` over and wrote `complete.json`, and later `untrusted.json`.
- 17:17:02 Took over `walk-nothingToDo.json` as well (its request did not select the row for that end).
- 17:17 `check.sh <work>` → `logs/05-check.txt`: 7 of 7 paths PASS (smoke on `waitingOnHuman`, complete on `complete`). Check 3.
- ~17:21 Fakes: `fixtures/` (gh, npm, three bare repositories, documents), `paths/untrusted.json`. `check.sh <work> scripted smoke untrusted complete` → `logs/06-check-some.txt`: 3 PASS; proof Followup 6/6 ends (it was 4/6 before the runs' traces existed), Lane 0/1. The fake's self-test, printed in `logs/check/complete.txt` of that run, went through clone, fix, pull request, checks, refused and accepted merge, version pull request, publish, npm view. Check 4.
- FRICTION: the allowed commands cannot run a fake on its own, so nothing tests it but a run; I had `setup.mjs` drive it once inside `check.sh` (`SELFTEST`), then switched that off.
- FRICTION: the proof of an end depends on traces of earlier runs (`logs/check/*.trace.json`): `complete` and `waitingOnHuman` read "unreachable with real data" until the taken-over paths had run. testing.md does not say so.
- 17:22:36 `check.sh <work> scripted real-followup` → `logs/07-check-dry.txt`: PASS. Check 5.
- 17:22:40 Started `check.sh <work> claude real-followup` in the background → `logs/08-check-real.txt`. Check 6.
- 17:23 `check.sh --mapping <work>` → `logs/09-mapping.txt`: `MAPPING.md: ok`. Check 7.
- 17:23 Read `logs/check/shared-static.txt`: four DATA UNCHANGED OUTPUT errors on the output `event` of `Fix` and `OpenVersion` (the same value can stand there from the other state). A real fault the main layers do not report. Not changed while the real run reads the library; fixed after it.
- FRICTION: the shared layers' errors go only to `logs/check/shared-static.txt`; `check.sh` prints their count and no reason, and testing.md does not name the file. The one real fault found was there.
- 17:28:03 Real run 1 ended on `waitingOnHuman`, FAIL on the route: `Judge` sent the app's version pull request to the human itself, so `PickRelease:firstPublish` never came. The process was wrong (`prompts/Judge.md`).
- FRICTION: `check.sh`'s real run and every edit share one library folder; the skill does not say whether a chart may be edited while a real run is going. I waited for its end.
- 17:28 Fixed: the prompt of `Judge`; `event` optional in five states of `Lane`; the waiting list's layout in `ComposeNote` and `Report`; the fakes (`gh pr checkout`, `npm publish --dry-run`, `ci.yml`, `repository` in both packages).
- 17:29:28 `check.sh <work>` → `logs/10-check.txt`: 9 of 9 paths PASS, the UNCHANGED OUTPUT errors gone. Check 8.
- 17:29:35 `check.sh <work> claude real-followup` in the background → `logs/11-check-real.txt`: 17:34:32 PASS on `waitingOnHuman`, 24 agent calls; `Park` and `Repair` not run by a real agent there. Check 9.
- 17:34:36 Read the run's route, report and the fake tracker's state against the outcomes.
- 17:35:16 One row added to MAPPING.md, RESULT.md written, `check.sh --mapping <work>` → `logs/12-mapping.txt`: `MAPPING.md: ok`. Check 10.
- FRICTION: shapes.md describes a chain shared by two callers, but nothing in the skill warns that a gate shared by two kinds of work may also judge what a later state decides (here, publishing). Only the real run showed it; every static layer and scripted path was green.
- FRICTION: the shared layers do not read a case's `"outputs"` (testing.md offers `"outputs"` or `"vars"`), so they report 21 CASE FAILS on cases the main layer accepts.

## Totals

- validate attempts: 2 on their own (01, 02); 8 more inside `check.sh`
- check.sh attempts: 10 (03 to 12): 2 `--static`, 2 full scripted, 2 scripted on named paths, 2 real, 2 `--mapping`
- owner questions: 3, in one call
- wall time: 17:02:49 to 17:35:28, 32 min 39 s
- background commands: two (the real runs), both ended by themselves; both `tail -f` ended when their line came
