# LOG: eval i8 s7-followup-skill

Start: 10:10:42

| time | action | command | result |
| --- | --- | --- | --- |
| 10:10:42 | Install dependencies | `pnpm install` | Done in 4.7s (2 bin-link warnings for apps, harmless) |
| 10:11 | Read the skill and its four references, the example `Talk`, and `Summarize`, `TeamPoll`, `Triage` examples | `cat` | read |
| 10:11 | Read the source | `cat .../s7-followup-skill/source.md` | a 6-step agent skill (follow-up issues, lanes, gate, release, hand off) |
| 10:14:17 | Created work folder, `.gitignore` with `.home/` | `mkdir -p ...` | ok |
| 10:14:21 | Wrote MAPPING.md (53 rows, 5 ends, 5 loops, people, goals) | Write | ok |
| 10:15 | Wrote process.json + process.fsm.json for Followup and Lane | Write | ok |
| 10:16:27 | validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 errors (24 leaves without triggers) — step 2 done |
| 10:16:40 | Goals section written in MAPPING.md (step 3) | Write | every fact has a child |
| 10:18:20 | Wrote triggers + handlers for Followup and Lane | Write | — |
| 10:18:40 | validate (quick run, not saved quick run) | `$FSM validate processes` | P2 ×13: triggers return `failed` not declared in leaf events; added `failed` to those leaves' events |
| 10:19:02 | validate #2 | → logs/02-validate.txt | `valid: Followup, Lane` (prompts not yet written; validate does not check them) |
| 10:19:52 | Wrote 13 prompts (5 Followup, 8 Lane) | Write | — |
| 10:20:42 | Wrote stand-ins (`scripted/followup.ts` + `tracker.json`, `scripted/lane.ts`); validate #3 | → logs/03-validate.txt | `valid: Followup, Lane` |
| 10:21:20 | Wrote the fake: `fixtures/setup.sh` + `build-workspace.mjs` (tracker, docs, bare git origins, bin/ci, version-pr, publish, npm-view, registry; trust list kept outside the workspace); tried it by hand in the scratchpad | `sh setup.sh`; `bin/ci`, `bin/version-pr`, `bin/publish`, `bin/npm-view` | ci green, version PR #900, publish green for core, 404 for legacy and widgets |
| 10:21:44 | First path `resolved-list`; check.sh #1 | `CHECK_LIMIT=90 check.sh .` → logs/04-check.txt | PASS resolved-list |
| 10:22:34 | Wrote 12 more paths; check.sh #2 | `CHECK_LIMIT=90 check.sh .` → logs/05-check.txt | 13/13 PASS, no AMBIGUOUS |
| 10:23:40 | Sanity: mutated a copy of `branch-same-declined` (route, files, forms, vars) and ran `trace.mjs check` | `node trace.mjs check mut.json ...` | 4 mismatches reported, exit 1: the checks do bite |
| 10:23:49 | Park's steps repeated the `Waiting on human:` prefix in report/progress (read the files of `branch-same-declined`); fixed the Park prompt (steps alone) and stand-in, tightened two path checks; check.sh #3 | → logs/06-check.txt | 13/13 PASS, no AMBIGUOUS |
| 10:24:58 | Wrote `paths/real-resolved.json` (acme/core#1, fix + gate + release with the real CLI agent) | Write | — |
| 10:25:05 | check.sh claude #1 (real agent) | `CHECK_LIMIT=3000 check.sh . claude real-resolved` → logs/07-check-claude.txt | FAIL (expected resolved, got waitingOnHuman), 3m50s: issue fixed, reviewed, judged merge, merged; version PR #900 opened green; its Review went `failed` → Stuck |
| 10:29:05 | Read the job files: `agent.Review.2.json` outputs `reviewedSha: "\"76431ae…\""` (a JSON-quoted string), so `reviewedSha === handback.headSha` failed | `node -e ... jobs/agent.Review.2.json` | cause found |
| 10:29:16 | Fix: Review prompt asks for a bare SHA; Review and FixFindings triggers compare SHAs with quotes/space stripped; validate #4 | → logs/08-validate.txt | `valid: Followup, Lane` |
| 10:29:16 | check.sh #4 (scripted, after the trigger change) | → logs/09-check.txt | 13/13 PASS, no AMBIGUOUS |
| 10:29:40 | check.sh claude #2 (real agent) | `CHECK_LIMIT=3000 check.sh . claude real-resolved` → logs/10-check-claude.txt (run output copied to logs/10-real-resolved-run.txt) | FAIL (expected resolved, got waitingOnHuman), 4m50s: Fix green, Review ok, Judge `merge` with one real high finding (fail-open scope spread) fixed along, Merge really merged and closed, but returned `merged.pr: "acme/core#1"` (the ticket, not the PR number) → `Merge:failed` → Stuck |
| 10:34:30 | Fix: Merge and OpenVersionPr prompts give `pr` as a number and SHAs as bare hex; Merge trigger compares `Number(pr)` | Edit | — |
| 10:34:44 | validate #5; check.sh #5 (scripted) | → logs/11-validate.txt, logs/12-check.txt | valid; 13/13 PASS, no AMBIGUOUS |
| 10:35:40 | check.sh claude #3 (real agent) | `CHECK_LIMIT=3000 check.sh . claude real-resolved` → logs/13-check-claude.txt, run output logs/13-real-resolved-run.txt | PASS real-resolved (resolved), 5m: test-first fix, a real high fail-open finding fixed along with its gate record, merged + closed, 1.0.1 published and confirmed, Progress comment posted |
| 10:40:50 | Read what the real agents wrote (collect.md, progress.md, report.md, verdict.md, tracker JSON, origin git log, registry) against MAPPING outcomes | `cat`, `git log` | meets the outcomes; differences noted in RESULT.md |
| 10:41:15 | Wrote RESULT.md (scripted summary, real-agent runs, counts, fakes, 11 ambiguities, untested routes) | Write | — |

## FRICTION

- FRICTION: **Output value shapes are not fixed by the chart, and the real agent fills them loosely.** Twice the real run failed on a correct piece of work: `Review` returned `reviewedSha` as a JSON-quoted string (`"\"76431ae…\""`), and `Merge` returned `merged.pr: "acme/core#1"` (the ticket) instead of the PR number. code.md says "a prompt fixes the shape" but gives no example for scalar fields (a number, a bare SHA), and validate cannot see it. Instead: gave every id field an explicit type in the prompt (`"pr": <number>`, "bare 40-character hex") and compared SHAs/PR numbers normalized in the triggers.
- FRICTION: **No pattern for "per item, strictly in sequence".** patterns.md has fan-out (parallel children) but nothing for "a lane works its issues strictly in sequence". Instead: a data decision `Pick` with a `position` counter that the leaving triggers (`Merge`, `Park`, `Stuck`) raise by assigning, and a `Work` composite re-entered per item.
- FRICTION: **A shared sub-chain cannot be reused** ("Run the gate on it like any other pull request"). Keys may not repeat at another depth, and "A step two composites share" covers one state, not a chain (Review → Judge → FixFindings). Instead: one `Work` composite for both issue PRs and the version PR, with routers `Kind` and `MergeKind` (a separate `Gate` process would have needed results passed back through shared data, rule 4).
- FRICTION: **"one path per agent check that the stand-in gets wrong once" does not scale.** This source has 13 agent states and about 10 trigger checks; a wrong-once path for each would double the path count. The skill gives no way to prioritise. Instead: wrong-once paths for the two checks that loop (`Collect:unordered`, `Fix:ciRed`); the other checks go to `failed`/`Stuck`, listed as untested in RESULT.md.
- FRICTION: **Linked documents we do not have** (LANE-BRIEF.md, REVIEWER-BRIEF.md): SKILL.md says "a start parameter when a step works from it", but says nothing about what the fake should contain. Instead: put short briefs written from the source's own description into the fake workspace (under the single `workspace` parameter), and listed them in RESULT.md.
- FRICTION: **A trust switch "never in a file the agent reads" is impossible with a file-based fake.** `bin/publish` must read the trusted-publisher list somewhere; the agent can read `bin/publish`. Instead: kept the list outside the workspace (`fixtures/.registry-server/`); a determined agent can still find it. The real path does not take the 404 route, so it did not matter here.
- FRICTION: **check.sh overwrites the run's log** (`logs/check/<path>.txt`) and the run home on every rerun, so the first real-agent run's full transcript and job files were lost (only the summary in logs/07-check-claude.txt and my notes remain). Instead: copied `logs/check/real-resolved.txt` to `logs/<nn>-real-resolved-run.txt` after the later runs.
- FRICTION: **CHECK_LIMIT for a real run with many agent states**: the default 1200 s per path is a guess the skill does not size; a lane with ~12 agent calls could exceed it. Instead: `CHECK_LIMIT=3000` (runs took 4–6 minutes, so the default would have done).
- FRICTION: **Cloud-only steps** ("attach it with `add_repo` ..., clone it, and register it") have no local meaning. The skill is silent. Instead: `Prepare` clones the fake origin; noted in MAPPING row 9.
- FRICTION (minor): `"the session claims each issue"` comes before the checks in the source's list but the checks decide whether to claim; I put the claim in `Collect` after the checks.

## Totals

- validate attempts: 6 (5 saved in logs/01, 02, 03, 08, 11; 1 unsaved quick run at 10:18:40)
- check.sh attempts: 8 (5 scripted: logs/04, 05, 06, 09, 12; 3 with the real agent: logs/07, 10, 13)
- paths: 13 scripted, all PASS, no AMBIGUOUS; 1 real-agent path, PASS on its third run
- wall time: 10:10:42 → 10:41:21 (30 minutes)
