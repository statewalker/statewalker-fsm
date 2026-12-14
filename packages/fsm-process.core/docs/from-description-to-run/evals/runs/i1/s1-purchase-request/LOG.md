# LOG — eval i1 / s1-purchase-request

Start: 22:13:42

- 22:13:42 — install dependencies — `pnpm install` — done in 3.2s (warnings: fsm-process bin missing in dist/, harmless; CLI runs from source)
- 22:13:45 — read the skill — `cat .claude/skills/fsm-process-from-description/SKILL.md` — 6 steps, work layout, CLI
- 22:13:50 — created work folder, logs/, .gitignore (`.home/`) — `mkdir -p …; echo .home/ > .gitignore` — ok
- 22:13:52 — read source — `cat …/scenarios/s1-purchase-request/source.md` — 5 steps, 2 ends (ordered, rejected), 1 loop (send back)
- 22:14:10 — read the four reference files — `cat reference/{patterns,chart,code,testing}.md` — ok
- 22:15:12 — wrote MAPPING.md (7 rows, 3 ends, 1 loop) and the goals table — `Write MAPPING.md` — ok
- 22:15:12 — wrote process.json + process.fsm.json (6 leaves) — `cat > processes/PurchaseRequest/…` — ok
- 22:15:12 — validate the chart (expect only P1) — `node scripts/cli.mjs validate processes > logs/01-validate-chart.txt` — 6 × P1 (no trigger), nothing else
- FRICTION: SKILL step 1 asks for a 'kind' column but patterns.md has no pattern for a person choosing among N options *with free text* (manager: approve/reject/send back + a question). 'choice' returns only { choice }. Instead: a 'questions' ask with a 'decision' string (enum) and an optional 'question' field; the trigger maps decision → event.
- FRICTION: chart.md does not say whether a 'questions' schema may use 'enum' on a string property; I used it and validate accepted it (not checked whether the UI honours it).
- 22:15:12 — wrote triggers/purchase-request.ts and handlers/main/purchase-request.ts — `cat > …` — 6 triggers, 5 handlers (CheckAmount is trigger-only)
- 22:15:12 — validate with code — `node scripts/cli.mjs validate processes > logs/02-validate-code.txt` — valid: PurchaseRequest
- 22:17:28 — wrote 5 answers files under paths/ — `cat > paths/*.json` — small-approve-ordered, large-finance-approve-ordered, manager-reject, large-finance-reject, sendback-then-approve-ordered
- 22:17:28 — run attempt 1: small-approve-ordered — `(sleep 120; echo quit) | $FSM run PurchaseRequest --library processes --answers paths/small-approve-ordered.json --home .home/small-approve-ordered > logs/03-run-small-approve-ordered.txt` — ended (failed) — expected ended (ordered)
- 22:17:28 — run attempt 2: large-finance-approve-ordered (same loop) — `… > logs/04-run-large-finance-approve-ordered.txt` — ended (failed); loop then hung on 'sleep 120' holding stdin; stopped the shell
- 22:17:28 — inspect the failed run — `$FSM inspect 0334a33f… --home .home/small-approve-ordered --history > logs/05-inspect-small-approve-ordered.txt` — ManagerReview → failed: 'declared outputs did not change: question'
- FRICTION: neither chart.md nor code.md says that EVERY declared output of a leaf must change on EVERY exit (else the engine sends 'failed', check 'outputs'). An output only meaningful on one branch (the manager's 'question' on sendBack) fails approve/reject. Fix: assign question: "" on approve/reject.
- FRICTION: testing.md's advice '(sleep 600; echo quit) | $FSM run …' keeps the shell blocked for the full sleep even after the run ended — the run printed 'ended' but the pipeline waits for sleep. Instead: a shorter sleep and per-path background runs / timeout.
- 22:17:29 — fix: ManagerReview assigns question: "" on approve/reject; revalidate — `$FSM validate processes > logs/06-validate-fix-outputs.txt` — valid: PurchaseRequest
- 22:18:28 — run attempts 3–7: all five paths in parallel, fresh .home — `( (sleep 20; echo quit) | timeout 30 $FSM run PurchaseRequest --library processes --answers paths/<p>.json --home .home/<p> > logs/<nn>-run-<p>.txt ) & … wait` — 07 small-approve-ordered: ended (ordered); 08 large-finance-approve-ordered: ended (ordered); 09 manager-reject: ended (reject); 10 large-finance-reject: EMPTY output, no home; 11 sendback-then-approve-ordered: ended (ordered)
- FRICTION: running several `scripts/cli.mjs` at once is unsafe: each call bundles the CLI into the same tmp/cli/bin.mjs, and one of five parallel runs produced no output and no run home. The skill does not say to run paths one at a time. Instead: reran that path alone.
- 22:18:28 — run attempt 8: large-finance-reject alone — `(sleep 20; echo quit) | timeout 30 $FSM run … --answers paths/large-finance-reject.json --home .home/large-finance-reject > logs/12-run-large-finance-reject.txt` — ended (reject)
- 22:18:28 — checked routes from the run logs (forms answered per path) — `grep 'answers root/' logs/*-run-*` — small: no finance; large: FinanceReview; sendback: Revise then ManagerReview/2, amount 450 → no finance
- FRICTION: the root's two rejecting ends both print 'ended (reject)' — the run's end event cannot tell the manager's rejection from finance's. Kept one event name per the source ('when anyone rejects it'); the variables managerDecision/financeDecision tell them apart.
- FRICTION: the SKILL's step-5 'done' mentions inspect for parallel paths only; nothing says how to check a branch was really taken (e.g. finance skipped for ≤1000). Used the 'answers root/<State>' lines of each run log.
- 22:18:38 — wrote RESULT.md — `Write RESULT.md` — 5 paths, all expected ends

## Totals

- validate attempts: 3 (logs/01, 02, 06)
- run attempts: 8 (logs/03, 04 failed; 07–11 parallel batch, 10 empty; 12 rerun) — 5 of 5 paths end as expected
- wall time: 22:13:42 → 22:18:38
