# LOG — eval i7, s1-purchase-request

Work folder: `packages/fsm-process.core/docs/from-description-to-run/evals/runs/i7/s1-purchase-request/` (below: `<work>`). `FSM=node packages/fsm-process.core/scripts/cli.mjs`, `CHECK=.claude/skills/fsm-process-from-description/scripts/check.sh`.

| Time | Action | Command | Result |
| --- | --- | --- | --- |
| 01:35:32 | Start; read SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps + 5b; rules 1–6 read |
| 01:35:39 | Created work folder, `.gitignore` (`.home/`), installed deps | `mkdir -p <work>/logs <work>/.home; pnpm install` | Done in 3.4s; 3 WARN "Failed to create bin … dist/node/bin.js" |
| 01:35:45 | Read the source | `cat evals/scenarios/s1-purchase-request/source.md` | 5 steps, 2 ends (ordered, rejected) |
| 01:35:50 | Read reference/chart.md, patterns.md, code.md, testing.md, the `example/` Talk process and check.sh | `cat reference/*.md; cat example/**` | Talk is almost this source's shape (send back + extra approver by threshold) |
| 01:36:29 | Step 1 + 3: wrote MAPPING.md (stages, ends, declines, loops, people, resources, Goals) | write `<work>/MAPPING.md` | 17 rows, 2 ends, 4 declines, 2 loops |
| 01:36:48 | Step 2: wrote `process.json`, `process.fsm.json` (root: Request, Approval{Manager, Amount, Finance, Approved}, Order) | — | — |
| 01:36:48 | validate #1 (chart only) | `$FSM validate <work>/processes` → `logs/01-validate-chart.txt` | 6 × P1 only (no triggers yet), as step 2 expects |
| 01:37:08 | Step 4: wrote `triggers/purchase-request.ts`, `handlers/main/purchase-request.ts` | — | — |
| 01:37:08 | validate #2 | `$FSM validate <work>/processes` → `logs/02-validate-code.txt` | `valid: PurchaseRequest`, no warnings |
| 01:37:30 | Step 5: wrote 12 path files | write `<work>/paths/*.json` | all valid JSON |
| 01:37:30 | check.sh #1 | `CHECK_LIMIT=90 $CHECK <work>` → `logs/03-check.txt` | 12/12 PASS, 4 NOTE (status on `ordered`), no AMBIGUOUS |
| 01:37:50 | Added `sendback-unchanged-ordered` (unchanged resubmission then approve: Amount must fire again on an unchanged `request`) | write path | — |
| 01:37:55 | check.sh #2 | `$CHECK <work>` → `logs/04-check.txt` | 13/13 PASS, same 4 NOTE, no AMBIGUOUS |
| 01:38:20 | Step 5b: no agent states → "none: no agent states" in RESULT.md | — | skipped as the skill says |
| 01:38:35 | Step 6: wrote RESULT.md | write `<work>/RESULT.md` | — |
| 01:39:00 | Wrote LOG.md, committed work folder, pushed | `git add <work>; git commit; git push` | see below |

## FRICTION

- FRICTION: the skill (patterns.md, "A decision made from data") says to add `state:visit` to a decision trigger's watch only "when one branch is a variable being absent". It is silent on whether a decision leaf re-entered with an **unchanged** input variable (a send-back resubmitted unchanged, then approved) fires again, which is exactly the "loop repeated with unchanged data" case testing.md asks for. Did instead: watched `["var:request", "state:visit"]` in `Amount` defensively and added path `sendback-unchanged-ordered` to prove it fires; did not test whether `var:request` alone would hang.
- FRICTION: the source names no role for "whoever orders", and the skill (patterns.md: "addressees are roles only") gives no rule for naming a role the source leaves anonymous. Did instead: invented role `purchaser` and listed it in RESULT.md. Same for "their manager": a role `manager` cannot bind the requester's own manager; noted, not modelled.
- FRICTION: the skill is silent on a send-back that carries no question (the `Chair` example in code.md sends back with `question` undefined, which then becomes `facts.reason: undefined`). The source says "with a question", so following "Asked until given" I added an `unusable` self-loop on `Manager` and a `managerNote` variable for the re-asked form (code.md, last bullet). The example's own pattern would have sent an empty question to the requester.
- FRICTION (minor): `pnpm install` warns "Failed to create bin … fsm-process.core/dist/node/bin.js" (dist not built). The skill uses `scripts/cli.mjs`, which worked, so nothing needed; the warning is noise at step 0.
- FRICTION (minor): SKILL.md orders Goals (step 3) after the chart (step 2); for a source this small I wrote the Goals section in the same pass as the mapping, before the chart, and checked it against the chart after validate #1. No change was needed.
- FRICTION (minor): check.sh prints a `NOTE` for `vars.status` on every `ordered` path. testing.md says this is fine "for the end's result", and SKILL.md step 1 asks for the end's requirement to be checked on every route into it, so the NOTE is expected noise; kept the checks.

## Totals

- validate attempts: 2 standalone (+1 inside each check.sh run)
- check.sh attempts: 2 (both all-PASS)
- wall time: 01:35:32 → 01:39 ≈ 4 min
