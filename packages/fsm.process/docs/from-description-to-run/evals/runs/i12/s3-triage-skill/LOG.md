# LOG: eval i12, s3-triage-skill

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i12/s3-triage-skill` (`$W` below).
`FSM="node packages/fsm.process/scripts/cli.mjs"`, `CHECK=.claude/skills/fsm-process-from-description/scripts/check.sh`.

| time | action | command | result |
| --- | --- | --- | --- |
| 13:08:23 | start; read the skill SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, engine rules, work-folder layout |
| 13:08:30 | read the source | `cat …/scenarios/s3-triage-skill/source.md` | an agent skill: /triage with 4 kinds of request, 5 steps per item, override, templates |
| 13:08:37 | pnpm install at the root | `pnpm install` | done in 4.8s; warnings: bins of apps not built (dist missing), not needed by cli.mjs |
| 13:08:37 | created work folder, `.gitignore` (`.home/`), `logs/` | `mkdir -p $W/logs; echo .home/ > $W/.gitignore` | ok |
| 13:09:10 | read reference/chart.md, patterns.md, code.md, testing.md | `cat reference/*.md` | read whole |
| 13:10:00 | read check.sh, example Talk, engine examples Triage and Summarize | `cat scripts/check.sh …` | `claude` CLI 2.1.348 is installed (step 5b possible) |
| 13:13:25 | step 1: wrote MAPPING.md (31 stage rows, moved/left out, otherwise, ends, loops, persons, goals) | `Write MAPPING.md` | one process `IssueTriage`, composites Queue, TriageItem, Override, Apply |
| 13:14:50 | step 2: drew the chart (tools/chart.mjs writes process.fsm.json; process.json by hand) | `node $W/tools/chart.mjs` | 25 states, 4 composites |
| 13:14:50 | validate #1 (chart only) | `$FSM validate $W/processes` → logs/01-validate-chart.txt | 21 errors, all P1 (no trigger yet): step 2 done |
| 13:14:50 | step 3: Goals section already in MAPPING.md; every fact has a child, every child a fact | — | ok |
| 13:16:10 | step 4 (fakes): scripted/tracker.json (15 items + judgments), fixtures/tracker/bin/tracker.mjs, fixtures/docs (AGENT-BRIEF, OUT-OF-SCOPE fakes), fixtures/repo, fixtures/setup.sh | `Write …` | — |
| 13:16:40 | tried the fake in a fresh copy (setup.sh, tracker list/diff, npm test on main and pr/7, the bugs) | `cp -r fixtures $SCRATCH/fx; sh setup.sh; …` | `node --test test/` found no file (fixed to `node --test`); title bug did not throw (fixed) |
| 13:17:07 | re-tried the fake | same | main: tests fail 1; pr/7: pass 1; #12 TypeError; #57 RangeError; csv exists |
| 13:17:50 | step 4: triggers/issue-triage.ts (one per leaf), handlers/main/issue-triage.ts (8 forms); renamed downstream inputs to trigger-normalised vars (itemRef, targetRole, nowState, recCategory…) in tools/chart.mjs | `Write …; sed …; node tools/chart.mjs` | — |
| 13:18:32 | validate #2 | `$FSM validate $W/processes` → logs/02-validate.txt | `valid: IssueTriage`, no warnings |
| 13:19:13 | step 4: 9 prompts (prompts/*.md) | `cat > prompts/…` | — |
| 13:19:50 | step 4: stand-ins scripted/issue-triage.ts (9 agent states) | `Write` | — |
| 13:20:02 | validate #3 | `$FSM validate $W/processes` → logs/03-validate.txt | `valid: IssueTriage`, no warnings |
| 13:20:55 | step 5: wrote 21 path files (tools/paths.mjs writes paths/*.json) | `node $W/tools/paths.mjs` | 21 paths: every end, every loop, declines, failed, checkFailed |
| 13:20:58 | check.sh #1 (all paths, CHECK_LIMIT=90) | `CHECK_LIMIT=90 $CHECK $W` → logs/04-check.txt (+ logs/check/) | 21/21 PASS, no AMBIGUOUS (exit 0), 79 s |
| 13:22:30 | read logs/check/triage-needs-info.txt and gather-failed.txt to see the checks bite (route, Draft visits 2, vars) | `tail logs/check/…` | as intended |
| 13:22:35 | step 5b: wrote paths/real-triage-ready-for-agent.json (#12, main chain through Post, checks on fixtures/tracker/log.jsonl and items/12.json) | `Write` | — |
| 13:22:38 | check.sh #2 with the real agent (CHECK_LIMIT=2400, background) | `$CHECK $W claude real-triage-ready-for-agent` → logs/05-check-real.txt | PASS (readyForAgent) in 87 s; 6 agent states by `claude`; not run by a real agent: Grill Plan Query |
| 13:24:30 | read the real agent's files (context, recommendation, verify, comment, posted) and the fake tracker's log | `head …/data/*.md; cat world/tracker/log.jsonl` | outcomes met; label then comment, no close; copied to logs/real-agent-files/ |
| 13:25:50 | step 6: wrote RESULT.md (both summaries, runs, fakes, ambiguities, declines, untested checks) | `Write RESULT.md` | — |
| 13:26:30 | end; totals below | — | — |

## FRICTION

- FRICTION (declines, patterns.md "Declines"): the rule sends a decline "to the source's end that is not a success … even when that end names an act nobody did". Every non-success end of this source (needs-info, wontfix, needs-triage) is a write on the tracker, and the source itself forbids acting in one case ("ask the maintainer before doing anything else"). The skill is silent on a decline whose only source ends are outside effects. I did: direction/decide declines → `needsTriage` (labels only, hands the item back to the maintainer); the conflict decline and override declines → a new `cancelled` end (nothing posted).
- FRICTION (computed project paths vs outside effects): the agent-skill rule says files the source writes into the user's project are "output files at the same relative paths", but `.out-of-scope/<slug>.md` and ADR files have computed names, and code.md says a computed path needs a code state writing it from a variable. Neither rule says which wins for a file in the user's *repository* (an outside resource given as a parameter). I made the repository write an outside effect of `Post` (drafted as `out-of-scope.md` + `oosSlug`, checked, then written by the agent), kept `GLOSSARY.md` an output file, and left ADRs as proposals inside `grill.md`.
- FRICTION (test volume): testing.md asks one wrong-once path per agent check and "one failing path" per check that fails at once; with 9 agent states that is ~9 more paths of the same `failed` end. The ">3 agent checks" allowance names only wrong-once paths; I applied it to fail-at-once checks too (Draft's loop has its two paths; the rest are listed untested in RESULT.md).
- FRICTION (two forms for one decision): "Recommend … Wait for direction" then "Verify … report what happened" becomes two nearly identical forms (`direction`, `decide`) by the "report after the person decided" pattern; the skill does not say whether the first could be dropped. Kept both.
- FRICTION (A2 renames): a trigger may not reassign its agent's declared outputs, so every normalised value needs a second name (`itemRef`, `targetRole`, `recCategory`, `recState`, `recGrill`, `nowState`, `itemCategory`, `itemList`), and downstream inputs must be renamed by hand; the skill shows one example (`ticketList`) but not the knock-on edits to other states' inputs. Did the renames in tools/chart.mjs.
- FRICTION (helper placement): "a helper's strings are checked as the export above it, or not at all" only implies that helpers must sit above the first export to keep problem strings out of P2; I put all helpers at the top of the triggers file. Validate passed with no warnings.
- FRICTION (stand-in for a multi-round `ask` agent): the skill says nothing of how many rounds a stand-in of a grilling agent should ask, nor how a path answers an open number of `agent-ask-n`; the stand-in asks one round, and the real path avoids grilling.
- FRICTION (minor, my own): one LOG time was first written from an estimate (13:20:40) instead of `date`; corrected to 13:13:25.

## Totals

- validate attempts: 3 standalone (01 P1-only, 02 valid, 03 valid) + 2 inside check.sh = 5
- check.sh attempts: 2 (scripted 21/21 PASS at the first attempt; real agent 1/1 PASS)
- wall time: 13:08:23 → 13:26:30 (about 18 minutes)
