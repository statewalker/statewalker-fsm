# LOG: A3b, s1-purchase-request

Written in one go at the end, not entry by entry as asked. Times come from `date` calls and file times; `~` marks one inferred from its neighbours.

- 19:14:23 Start. Read `SKILL.md` and `source.md`, listed the skill folder.
- ~19:14:30 Read `chart.md`, `tables.md`, `testing.md` (always), `people.md` (the source has people's steps), `shapes.md` (`Order` is reached from two branches), the example's files and `check.sh`. Not read: `agents.md`, `children.md`, `outside.md`, `waits.md` (no such stage).
- ~19:14:45 Read `docs/authoring.md` (events tables, forms), `docs/data-scopes.md` (searched), the Newsletter chart, parts of `scripts/mapping.mjs`; searched `src/` for `roles`.
- 19:15:05 Wrote `.gitignore`, `processes/PurchaseRequest/process.json`.
- 19:15:32 Wrote `processes/PurchaseRequest/process.fsm.json` (step 2), then `processes/cases.json`.
- 19:15:47 Wrote `MAPPING.md` (steps 1 and 3; drafted in thought before the chart, written after it).
- 19:15:50 `cli.mjs validate --strict <work>/processes` → `logs/01-validate.txt`: `valid: PurchaseRequest`, no warnings. (validate 1)
- 19:15:50 `check.sh --mapping <work>` → `logs/02-check-mapping.txt`: `MAPPING.md: ok`. (check 1)
- Step 4: nothing to write (no agent state, no outside system).
- 19:15:50 to 19:16:34 `check.sh <work>` → `logs/03-check.txt`: validate, build, routes, cases, dataflow ok; proof 2/2 ends; 12 of 12 paths PASS; smoke ended `ordered`. (check 2)
- 19:16:34 Read `logs/check/smoke.txt`, `proof.md`, `shared-static.txt`, `sequence.md`, `paths/smoke.json`: the forms show the request and the manager's question; the reopened form is pre-filled.
- 19:16:44 Compared the routes of all 12 runs with the ends and branches.
- Step 5b: skipped, no agent states.
- 19:16:47 onwards wrote `RESULT.md` and this log.

## Friction

- FRICTION: the forced end for declines. `people.md` ("Declines") sends a requester's withdrawal and an orderer's decline to the source's non-success end, here `rejected`, "even when that end names an act nobody did". The source ends a request on `rejected` only "when anyone rejects it", and a caller reading only the end cannot tell a withdrawal from a refusal. Followed the skill; `status` names the cause.
- FRICTION: the send-back reason is described two ways. `chart.md` (Loops) says a form reopened by a send-back does not show the reason; `docs/authoring.md` ("Forms are declarative for every leaf") says the engine appends it on a send-back. Also, `chart.md` asks the rejecting rule for a `reason` and for a `set` variable. Used only the variable `question`, shown by both forms, and gave no `reason`, so it cannot appear twice. Did not test which text is right.
- FRICTION: step 5 asks that each other line `check.sh` prints be fixed or contested, but it prints `not generated loop FinanceReview:reask` and `unproved … FinanceReview:reask` for a `reask` the form's schema makes impossible. Any form with only enum choices will print them. Contested in `RESULT.md`.
- FRICTION: versions disagree. The task says skill v20, `SKILL.md` and the generated smoke note say v22, `testing.md` mentions v21, the example's `smoke.json` says v20. Followed the files as they are.
- FRICTION: `SKILL.md` says `paths/` holds the generated `smoke.json` and one `real-*.json`; `check.sh` also writes `gen-*.json` (11 here), as `testing.md` says. Left them, as generated.
- FRICTION: `chart.md` asks for `roles` on states and the root, but no example shows its form (the Proposal example has none). Found in `src/definitions/scopes.ts` that it is a list of names; the sequence diagram shows them.
- FRICTION: the generated smoke path uses placeholder text and an amount of 0 euros, so it shows the form layout but not a believable request. Left it generated, as the skill asks.

## Totals

- validate attempts: 1 (plus the one inside the full `check.sh`)
- check.sh attempts: 2 (1 `--mapping`, 1 full)
- wall time: 19:14:23 to 19:17:23 (3 min)
