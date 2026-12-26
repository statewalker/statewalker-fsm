# Evaluation: F2i1 / s1-purchase-request (iteration 1, fractal skill F2)

Evaluator reruns in `/tmp/claude-0/s/243640987280/scratchpad/eval/F2i1/eval/s1-purchase-request/` (`scripts/` frozen copy, copies `a`, `b`, `s`, and `r` for the robustness path), `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, `CHECK_JOBS=1`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`. `cli validate --strict a/processes`: `valid: PurchaseRequest`. `check.sh --static --paths s`: `static: ok, 0 warning(s) (1 processes, 6/6 states reached, 2 ends witnessed; 5 table leaves, 458 cases; 6 reads checked)`. `check.sh --mapping`: `MAPPING.md: ok`. |
| C2 | 2 | All 12 paths PASS on both copies (see below). Expected paths: small approved+ordered (gen-ordered-2/3/4/6, each with a re-ask or loop; no plain one, but the route is the same), large both+ordered (gen-ordered-1, question-raises-amount), manager rejects (gen-rejected-3), finance rejects (gen-rejected-1), send back once then approve (gen-ordered-2, question-raises-amount): run. **Robustness path (send back twice, same question, unchanged resubmit): no path.** My own `r/paths/robust-twice.json` (ends ordered, visits FillIn 3 / ManagerReview 3) and `robust-twice-reject.json` both PASS, so the behaviour holds, but the session did not show it. 5 of 6 → 2. Ends `ordered`, `rejected` and the loop `ManagerReview:sentBack → FillIn` are all run by a path; both AmountCheck branches are taken (`branches: 2 decision branches, 2 taken by a path`); the decline routes (FillIn, Order) are run too (gen-rejected-2/4, exactly-1000). Only re-ask rows for declined manager/finance forms (`ManagerReview` and `FinanceReview` `declined`) are proved by the static layers alone (458 cases), not by a path. |
| C3 | 3 | Every source sentence has a MAPPING row and a state (MAPPING.md:7-15): FillIn, ManagerReview (3 outcomes), the loop back to FillIn with the question shown (process.fsm.json:51, run log `FillIn/2/request` showing "Your manager sent the request back with a question…" and prefilled fields), AmountCheck (`> params.financeLimit`, strict; exactly-1000 skips finance), FinanceReview (approve/reject only, `kind: approval`), Order recording `orderNumber`. Additions are owner-sanctioned and routed to the source's `rejected` end: withdrawal (Owner 1), cannot be ordered (Owner 2), mandatory rejection reason (Owner 4), orderer role (Owner 5, `assume`). Parameterising 1000 as `financeLimit` (default 1000) is not an invention. No agent, no child process. |
| C4 | 3 | People are `asks` (four forms), the amount decision is a table on data (process.fsm.json:113-117), no waits or parallel work in the source, so none. Flat chart, no composites: right for five single acts (CONTRACTS.md "Every part is one act, so there is no level 2"); the root has description, outcome and declared `outputs` (status, orderNumber, rejectionReason) written by the leaves (outputs flow up). **No agent states**: no tier/effort to judge, no agent prompt to quote. Path checks: the hand paths pin what makes them distinct (`exactly-1000`: `visits FinanceReview 0`, `vars request.amount 1000`, status `cancelled`; `question-raises-amount` pins the question shown and the raised amount reaching finance). The generated paths pin only a route, which never rules out an extra loop: `AMBIGUOUS gen-ordered-1: its checks also pass on gen-ordered-5, question-raises-amount`; none pins `status`/`orderNumber`. Generator weakness, not a chart fault. |
| C5 | 3 | Descriptions are imperatives ("Ask the manager to approve the request, reject it, or send it back with a question."), outcomes checkable facts naming the vars (`status is rejectedByManager and rejectionReason says why`), each event one fact. Root outcome produced by the leaves (MAPPING.md "Goals"). Small wording nit: AmountCheck events "The amount read above the finance limit". |
| C6 | 3 | Tables only, no code, no imports. Rules read only `forms.<own ask>`, `vars` they declare as inputs and `params`; `set` assigns fixed values, no counters. The only loop has a person in it, unbounded per Owner 3. Re-ask on blank text via `trim(...) != ""`. |
| C7 | 3 | `check.sh` on `a` and `b`: identical output (timings stripped) and every `logs/check/*.trace.json` equal after stripping ids/times (12/12 `same`): same ends, visits, vars, forms, children `{}`, files `{}`. |
| C8 | 3 | LOG.md: 1 direct validate (`--strict`), 9-10 check.sh runs (metrics `checkRuns 10`, `validateRuns 1`), 0 restarts, no dead end (only a failed `tail -r`, harmless). `logs/metrics.json`: 320 s wall (14 s owner), $2.19, 92 turns, 0 sub-agents, 5 contract diffs, no change. LOG.md was written at the end, not as it went (FRICTION 9). |
| C9 | n/a | No agent states. |

**Total: 23 / 24.**

Other checks: `contract.mjs diff a` → `STUBS   none` / `contracts: unchanged`; no `[stub]` text in `processes/`. `check.sh a` exits 1 only because of the AMBIGUOUS line on the generated `gen-ordered-1`.

## Expectations

| expectation | met |
| --- | --- |
| requester form (item, reason, amount) | yes, FillIn schema, all required, amount ≥ 0 |
| manager decision with 3 outcomes | yes, enum approve/reject/sendBack, comment as reason or question |
| finance approve/reject | yes, `kind: approval`, no send-back |
| order number entry | yes, Order, `orderNumber` stored and output |
| amount > 1000 → finance, ≤ 1000 → order | yes (exactly-1000 skips finance, 1000.5 goes to finance) |
| loop send-back → requester sees question → manager | yes (question-raises-amount, run log) |
| ends ordered ×2 routes, rejected by manager, by finance | yes, all run |
| no agent, no child process | yes |
| robustness: send back twice, same question, unchanged resubmit | process passes (evaluator's path), **no session path** |

## Findings

1. **skill, high**: the repeat of the person loop (same question twice, unchanged answer) is asked for in testing.md "Paths to write" but nothing in F2 SKILL.md step 5 or in check.sh output points at it (`paths-needed: 2 crossings, 2 covered`), and the generator takes the loop once. Fix: in `.claude/skills/fsm-process-from-description/scripts/static.mjs` generate a second path per person loop taking it twice with identical answers, or have `paths-needed.mjs` print a `LOOP-REPEAT` line; name it in F2 SKILL.md step 5.
2. **skill, medium**: generated paths pin only a route, so `check.sh` flags them AMBIGUOUS and exits 1 against base SKILL step 5's "no AMBIGUOUS". FRICTION 3: "Generated files are replaced on the next `--paths`, so there is no lasting fix, and `check.sh` ends non-zero." Fix: static.mjs writes exact `visits` and the end's output vars into each gen path, or trace.mjs exempts gen-* from AMBIGUOUS.
3. **skill, medium**: `F2-fractal-skill/scripts/contract.mjs:95-96` (`!inside(cid)`) drops a cell local to one part even when it is a root output, and parameter reads are not listed: `orderNumber` is missing from `contracts.json`. FRICTION 1: "`$K` leaves out a cell that one state uses, even when it is an output of the root … a refinement that dropped it would still print `contracts: unchanged`." Fix: include root-output cells the part writes and `param:<name>` reads.
4. **skill, low**: settle each person step's decline route in step 2 (F2 SKILL.md, reference/stub.md), and announce the per-stub DECLINE warning (FRICTION 2, 5).
5. **skill, low**: tables only names no way to show a notice; the rejection reason went to an output instead (FRICTION 4). Name a table form or say it is out of scope in F2 SKILL.md.
6. **engine, low**: `check.sh --static --paths` takes sample values from the hand paths, so a rerun rewrote 4 of 10 gen files (`gen-ordered-1/2/5`, `gen-rejected-1`) with identical routes; make the generated set independent of `paths/*.json`.
