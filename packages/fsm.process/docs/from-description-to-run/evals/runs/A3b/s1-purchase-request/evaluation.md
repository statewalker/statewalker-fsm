# Evaluation: A3b, s1-purchase-request

An evaluator with a fresh context wrote this. It reran everything from frozen copies of the skill v22 scripts (`/tmp/claude-0/s/950942491383/scratchpad/skill-v22/scripts`), with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. The work folder was copied to `…/eval/A3b/eval/s1-purchase-request/a` and `…/b`. A third copy, `c`, holds the robustness paths the evaluator added; the repository holds no such paths.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` printed `valid: PurchaseRequest`, with no warnings. `cli build processes --home <tmp>` printed `PurchaseRequest fa5af2ce…`. Inside check.sh, `validate --strict` was ok and `build` was ok (`a-check.txt`: `validate: ok; build: ok`). |
| C2 | 2 | All 12 paths PASS on copies a and b (see the table below). Every minimum path in `expectations.md` is run. The robustness path (sent back twice with the same question, resubmitted unchanged) is **not** among the session's paths. The evaluator's `robust-twice` (ordered through finance) and `robust-twice-reject` both PASS on copy c, so the chart handles it. 5 of 6 expected paths are covered (≥ ¾). |
| C3 | 3 | Each source sentence maps to a state in MAPPING.md, and each chart state appears in MAPPING.md: Request (with the question shown and the fields pre-filled on a send-back, `smoke.txt`: "Your manager sent the request back with a question"), ManagerReview (approve, reject, sendBack), CheckAmount (`> financeThreshold`, default 1000; `cases.json` pins 1000 → within and 1000.5 → above), FinanceReview (approve or reject, no send-back), Order (orderNumber). The ends are `ordered` and `rejected`. A declined form goes to `rejected`, which the source names, so this is not an invention. Nothing is invented: no agent, no child, no timer. |
| C4 | 3 | Every person's step is an `asks` form. The amount decision is a data rule in a table (CheckAmount, no form). There are no children or agents, and the expectations say none are needed. The hierarchy is flat: five leaves under the root, which is right for this size. No composite is needed. The root declares `outputs` `status` and `orderNumber`, and the leaves write them (`set`). Agent tier and effort: not applicable, because there are no agent states. There is no agent prompt, so there is no "Where this state sits" section to quote. |
| C5 | 3 | Descriptions are imperatives ("Fill in the purchase request…", "Review the request…", "Decide from the amount…", "Order the approved request…"). Each event description names one fact. Outcomes name variables: what, why, amount, question, status, orderNumber. The root's outcome is assembled from its children in MAPPING.md "Goals". A nit with no point lost: the approvals ("every approval its amount needs given before") are guaranteed by the routes but recorded in no variable. |
| C6 | 3 | There is no code: tables only, and there are no triggers or handlers to judge. The loops all go through a person (a send-back, re-asks), so they are unbounded on purpose (MAPPING.md says so). There are no imports. |
| C7 | 3 | Copies a and b printed the same summary (diff is empty except for timing lines). The final `vars` of all 12 paths match line by line, and the regenerated `paths/` are identical (`diff -r` is empty). There are no children. |
| C8 | 3 | LOG.md and metrics.json show 1 direct `validate --strict` (clean) and 2 check.sh runs (one `--mapping`, one full). There were no dead ends. Wall time was 190 s and the cost $1.20. |
| C9 | n/a | No agent states, so no real-agent path. |

Total: **23 / 24**.

## Paths (rerun)

| Expected | Path | Result |
| --- | --- | --- |
| small amount, approved, ordered | `smoke` (amount 0, with one send-back), `gen-ordered-3/4/5` (amount 1000, each with one re-ask) | PASS `ordered` |
| large amount, both approve, ordered | `gen-ordered-1` (1001) | PASS `ordered` |
| manager rejects | `gen-rejected-4` (answer), `gen-rejected-3` (declined) | PASS `rejected`, status managerRejected |
| finance rejects | `gen-rejected-5` (answer), `gen-rejected-1` (declined) | PASS `rejected`, status financeRejected |
| sent back once, then approved | `gen-ordered-2`, `smoke` | PASS `ordered` |
| robustness: sent back twice, unchanged resubmit | none in the session. The evaluator's `robust-twice` and `robust-twice-reject` (copy c) | PASS `ordered` / `rejected` |
| extra: withdrawal, order declined | `gen-rejected-2`, `gen-rejected-6` | PASS `rejected` |

The proofs cover the rest: `proof.md` reaches both ends by rule-sent events. `FinanceReview:reask` is the only pair left unproved, and the schema makes it impossible (both enum values and the decline are taken by rules), as the session contested in RESULT.md.

Path checks themselves: check.sh printed no `AMBIGUOUS` line, but some checks are vacuous in practice. Each generated path checks only `route`, `visits` and `vars.amount`. `gen-rejected-1` and `gen-rejected-5` have identical checks, and so do `gen-rejected-3` and `gen-rejected-4`. They differ only in their answers (a decline or a reject), and `trace.mjs:330` skips same-route pairs, so nothing pins that difference. No path checks `status`, which is the one output that tells the four `rejected` causes apart. No path has a `forms` check, although `reference/chart.md:23` says a generated path pins the send-back message.

## Findings

1. **skill, medium.** Generated paths do not pin the outputs that make them distinct: `status` is never checked, and same-route pairs are skipped by AMBIGUOUS. Fix: in `alternatives/A-skill/skill/scripts/static.mjs` and `scripts/shared`, write the end values of the root's declared outputs into each generated path's `vars`, and add a `forms` declined/answered check when two paths share a route. In `scripts/trace.mjs` ambiguous, flag pairs with the same route and the same checks.
2. **skill, medium.** Person loops are generated for one round only, so the expectations' robustness path (a second send-back, an unchanged resubmit) is never run by the session. Fix: in `reference/testing.md` step 8 and the generator, emit a two-round variant per person loop, with the second answer identical to the first.
3. **skill, low.** The texts contradict each other, and the check reports noise. `reference/chart.md:23` promises a `forms` check that generated paths do not have, and it disagrees with `docs/authoring.md` on whether a reopened form shows the reason. The session's friction: "FRICTION: the send-back reason is described two ways." A schema-impossible `reask` is reported as `unproved` and `not generated`. The session's friction: "FRICTION: … prints `not generated loop FinanceReview:reask` and `unproved … FinanceReview:reask` for a `reask` the form's schema makes impossible." Fix: align the texts, and have `routes.mjs` and `static.mjs` mark such a reask "impossible by schema".
4. **skill, low.** `reference/people.md:34` sends a withdrawal and an order decline to `rejected` "even when that end names an act nobody did". The session's friction: "a caller reading only the end cannot tell a withdrawal from a refusal". Fix: require a cause variable with a `vars` check on each decline path.
5. **skill, low.** The smoke path uses amount 0 and placeholder text, so it takes the shortest decision branch, not the finance branch. The session's friction: "the generated smoke path uses placeholder text and an amount of 0 euros". Fix: in `static.mjs`, carry the decision's case value back into `amount`, and prefer the route through the most states.
6. **engine, low.** The re-ask counters `Request_rounds`, `ManagerReview_rounds` and `Order_rounds` leak into the run's final `vars` (`logs/check/gen-ordered-3.txt`, `vars:` line). Fix: keep engine counters out of the reported vars.
7. **skill, low.** The generated paths in the repository (`paths/gen-ordered-2.json`, question "x") differ from what the frozen v22 scripts regenerate ("Smoke test: …"). Fix: stamp the generator version in every generated path's note.
