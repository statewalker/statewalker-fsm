# Evaluation: fz8 / s1-purchase-request

Formalize fz8 (top-down: Plan → Detail per phase → Merge → Validate → GapReview) at 9418f0b9, style tables, grouping phases. Rerun with the frozen snapshot's scripts (`frozen-fz8/.claude/skills/fsm-process-from-description/scripts/check.sh`, `FSM_CLI=frozen-fz8/packages/fsm.process/scripts/cli.mjs`) on two fresh copies (`scratchpad/fzi/fz8/s1-purchase-request/eval/s1-purchase-request/{a,b}`).

| C | score | evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: PurchaseRequest`, no warnings; `validate: ok; build: ok`; `check.sh --mapping`: `MAPPING.md: ok`. |
| C2 | 3 | 7/7 PASS in both copies. Expected paths: small ordered (`ordered`, amount exactly 1000), large ordered (`ordered-finance`, 1500 after edit), manager rejects (`repeat-question`), finance rejects (`finance-rejected`, 1000.01), send back once then approve (`ordered-finance`: one `sentBack` then `approved`), robustness (`repeat-question`: two send-backs with the same question, second answer identical to the first, manager seen a third time, ends `rejected`). Extras: decline-fill-in, decline-order, withdraw-at-question. No AMBIGUOUS line. |
| C3 | 3 | Every stage, the 3-way manager decision, the edit loop, the >1000 decision (param `financeThresholdEur`, default 1000), finance approve/reject with no send-back, order number. Purchaser role from the expert's answer (`cast:who-orders`); declines to `rejected` (allowed). No agent, no child. |
| C4 | 3 | People are `asks` (`questions`/`approval`), decision is a rule leaf `CheckAmount` (`vars.amountEur > params.financeThresholdEur`, process.fsm.json:483), loop unbounded with people in it, `AnswerQuestion` pre-fills the request (`defaults`, l.379-383) and shows the question (l.356). Hierarchy: one composite `FinanceApproval` (CheckAmount + FinanceReview), a real region with one purpose, description, outcome and `outputs.financeVerdict` written by its leaf `FinanceReview` and lifted to the root's outputs. No agent states, so no tier/effort to judge and no "Where this state sits" prompt to quote. Minor: the composite exits with its child's `withinThreshold` and claims role `finance` (finding 4). |
| C5 | 3 | Imperative descriptions, checkable outcomes, one fact per event; the root's outcome ("ordered with its order number recorded, or rejected with no order number") is produced by `Order` / the refusals (MAPPING Goals). Wording nits only ("The decision read the amount above…", Order's conditional outcome). |
| C6 | 3 | Tables style: 6 table leaves, 13 rules, 0 code lines (`code-size.json`); rules read only `forms.*`/`vars.*`/`params.*`; reasks are re-asks of the same form, no counters. |
| C7 | 3 | Both copies: same 7 PASS lines; every `*.trace.json` identical once timestamps and run ids are removed; no children. |
| C8 | 3 | `metrics.json`: 18 agent calls, 1 rework (WritePaths `revise`: "no path takes PurchaseRequest/AnswerQuestion:rejected", history l.531), Validate 1 visit, Check 1, Verify 1 round (`fault: none`); machine 406 s (6.8 min), $2.24, 1 question round of 4. |

**Total 24/24. C9 n/a.** Against fz7/s1 (24/24, 5.2 min, $1.80): same score, +1.6 min, +$0.44. The fz7 finding (AnswerQuestion:rejected untaken) is fixed here by the coverage rework (`withdraw-at-question`).

## Expert answers

All four are honoured: separate `purchaser` role (Order's `roles`); no special path for managers' own requests (MAPPING "out of scope" row); purchaser decline ends `rejected` (`decline-order` PASS); the gap question answered `rejected`, same route.

## Design stages

- **Plan** (`instances/root/data/model/plan.json`): sound: one workflow `HandleRequest` (`becomes: root`), roles right, ends `ordered`/`rejected`. It also declares lifecycle `RequestStatus` `becomes: tracked` with `declined` events that the chart neither holds nor uses (Merge's note in `merge.json`).
- **One phase** sufficed: `merge.json` has `seams: []`, every state in `HandleRequest`; Detail (one call, 94 s) wrote the whole chart, grouping CheckAmount + FinanceReview into `FinanceApproval` itself.
- **GapReview** found nothing (`gap-review.json`: `{"interactions": [], "phases": {"HandleRequest": []}}`). With one phase and no seams it could not find anything; it cost 11 s and $0.16.
- The real gap question (`gap:decline-after-approval:Order`) came from Gaps' code before planning, and it duplicated `states:decline-after:Order` with an opposite default (finding 1).

## Path checks

Each path pins what makes it distinct (route with `!` exclusions, visits, the edited amount `1500` shown to the manager and to finance in `ordered-finance`, the edited reason in `repeat-question`'s third review, `orderNumber` trimmed to `PO-1001`). There is no vacuous check; `check.sh` printed no AMBIGUOUS line. `decline-order` carries over an unchecked blank-item reask from `ordered` (harmless).

## Findings

See `evaluation.json`: (1) duplicate question with contradictory defaults, `formalize/processes/Formalize/handlers/main/formalize.ts`; (2) Plan + GapReview overhead on a one-phase process, `Formalize/process.fsm.json`, `handlers/main/formalize.ts`, `prompts/Plan.md`; (3) unkept `tracked` lifecycle, `prompts/Plan.md` + a Merge check; (4) composite exit names, `Detail/prompts/WritePhase.md`. There are no `FRICTION:` lines (an export, no LOG.md).
