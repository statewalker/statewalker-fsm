# LOG — eval i17 s8-onboarding

Note: entries after 01:37 were first written with guessed times; they were corrected from the files' modification times (`date -r`), which are given to the second where a file marks the step.

- 01:33:14 start. `pnpm install` at root → Done in 12.7s (2 bin-link WARNs for vscode app, harmless).
- 01:33:14 read SKILL.md and source.md (`cat`) → source has people, parallel teams, outside files, waits/deadlines, agent writing, cancel-at-any-point.
- 01:34 read reference/chart.md, code.md, testing.md, people.md, agents.md, children.md, outside.md, waits.md, shapes.md (`cat`) → all apply (person steps, agent writing, three teams in parallel, contract file, deadlines, cancel at any point).
- 01:35 read example/ (MAPPING.md, Talk, Programme, Notes, paths), scripts/check.sh, mapping.mjs, examples/processes/Trip (`cat`) → shapes understood.
- 01:37 checked CLI for a test clock (`cli.mjs --help`, grep) → none; form schema types are single (string|number|integer|boolean) (src/definitions/requests.ts).
- FRICTION: the source's dates are calendar dates in a form (start date in the request, a new date from the Head of People) but waits.md only gives "a start parameter in epoch ms, paths `$NOW+<ms>`"; `$NOW` becomes a bare number, so it cannot fill a string date field, and the CLI has no fake clock. Did instead: start parameter `startAt` (the signed offer's date, epoch ms) used when the request's optional `startDate` field is empty; a parameter `workingDayMs` (default 86400000) is the length of a working day for every lead time, so paths shrink a working day to 1 s. A date the Head of People gives is absolute (paths give one far ahead and withdraw at the send wait).
- FRICTION: "working days" — no reference says how to count them. Did instead: at the default day length, count back/forward skipping Saturday and Sunday (no holidays); at a test length, plain multiples.
- 01:39:18 designed chart (states, events, paths) in notes → writing MAPPING.md.
- 01:40:10 wrote MAPPING.md (stages, moved sentences, required contents, routes, Cast, Goals).
- 01:42:03 wrote process.json + process.fsm.json for Onboarding (generated from a scratch script, then edited by hand), ItSetup, Facilities, Payroll.
- 01:42:05 validate #1: `$FSM validate <work>/processes` → only P1 (no triggers) and A3 (no prompt) — step 2 done. logs/01-validate-chart.txt
- 01:42:11 check.sh #1 (--mapping): `check.sh --mapping <work>` → see logs/02-check-mapping.txt
  → MAPPING.md lacks no chart key; only "no path file paths/<name>.json" lines (paths not written yet).
- FRICTION: step 3's "done when check.sh --mapping prints MAPPING.md: ok" cannot hold before step 5, since step 1 asks rows to name the paths that check them and the lint wants those path files to exist. Did instead: took "every chart key present" as step 3's bar and reran the lint after writing paths.
- 01:44 wrote triggers/handlers for all four processes, prompts/Welcome.md, scripted/welcome.ts + welcome.json.
- 01:44:02 validate #2 → 1 warning P11 (Request handler reads `lastRequest`, undeclared). logs/03-validate-code.txt
- 01:44:08 declared `lastRequest` as Request output; validate #3 → see logs/04-validate-code.txt
- 01:44:26 wrote paths/main.json; check.sh #2 (`check.sh <work> scripted main`) → FAIL main (checkFailed): my Welcome check compared "Start time:" exactly, the prompt's line adds "on <date>". logs/05-check-main.txt
- 01:44:53 fixed the check (line starts with startTime); check.sh #3 main → see logs/06-check-main.txt
- 01:45:14   → #3 FAIL: a child's route step needs the `root.3/` prefix; fixed the path; check.sh #4 main → PASS (completed). logs/07-check-main.txt
- 01:46:37 stand-in fix (desk dropped only on the first draft, not on a revision after notes); wrote paths/long.json (every person-driven loop, rounds bound); check.sh #5 long → logs/08-check-long.txt
  → PASS long (completed) on its first run.
- 01:47:11 wrote paths overdue-moved, unconfirmed-stopped, withdraw-teams, withdraw-welcome, withdraw-review, request-declined, welcome-bound, survey-declined; check.sh #6 (all paths, `check.sh <work>`) → logs/09-check-all.txt
  → 9 PASS, NOT ENDED withdraw-welcome: the scripted Welcome finishes at once, so the withdraw form's answer never lands before the trigger (evaluated after the agent) sends `written`; the path then waits on a closed form for 300 s.
- FRICTION: shapes.md asks one withdraw path per kind of leaf, an agent at work included, but with stand-ins the agent's visit ends before the CLI can answer the withdraw form (it answers only once the run is quiet), and nothing in agents.md/testing.md says how to make a stand-in take time. Did instead: a `slowMs: 4000` entry in the stand-in's judgment table (scripted/welcome.json), keyed by the path's new-hire name "Noor Haddad".
- 01:54:41 check.sh #7 withdraw-welcome → PASS (cancelled), route Welcome -withdrawn-> Cancelled. logs/10-check-withdraw-welcome.txt
- 01:56:23 check.sh #8 (all paths) → 10/10 PASS, no AMBIGUOUS, no MAPPING.md line. logs/11-check-all.txt, logs/check/summary.txt. Step 5 done.
- 01:56:55 wrote paths/real-main.json at 01:49:22 (one manager revision round through Welcome); dry run check.sh #9 `check.sh <work> scripted real-main` → logs/12-check-real-main-scripted.txt
- 01:56:55→01:57:22 check.sh #10 `check.sh <work> claude real-main` (detached) → logs/13-check-real-main-claude.txt
  → PASS real-main (completed): two real Welcome visits (claude), the second applied the manager's bike-storage note and kept the rest; route as in the stand-in. logs/13-check-real-main-claude.txt, logs/check/summary-claude-real-main.txt
- 01:57:54 wrote RESULT.md (summaries, paths, untested routes, fakes, ambiguities, real agent).
- FRICTION: agents.md's real-run guidance says to read `outcome.call.outputs`/`.summary` from the job file; for the claude adapter `outcome.call.summary` was undefined here (the files were there in `outcome.files`). Did instead: read `outcome.files`.
- FRICTION (minor): testing.md's route syntax for a child (`root.1/Review:fix`) is easy to miss; my first route named a child state without its instance prefix and the check said only "not found after Request".
- 01:58:35 commit (`git add <work>`, message "eval i17 s8-onboarding") and push to claude/fsm-eval-i17-s8-onboarding.

## Totals

- validate attempts (standalone `$FSM validate`): 3 (logs/01, 03, 04); each check.sh run validates again.
- check.sh attempts: 10 — 1 `--mapping`, 3 `main` (2 FAIL, 1 PASS), 1 `long`, 2 all-paths (9/10 then 10/10), 1 `withdraw-welcome`, 1 `real-main` scripted dry run, 1 `real-main` with claude.
- paths: 10 scripted, 10 PASS; 1 real (`real-main`) PASS.
- wall time: 01:33:14 → 01:58:35 (about 25 minutes).
