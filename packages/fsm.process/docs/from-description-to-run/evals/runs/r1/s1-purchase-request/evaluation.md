# Evaluation: s1-purchase-request, r1 (Formalize3)

**Total: 23 / 24.** C9: n/a (no agent state).

The library is the Formalize3 compiler's output for `model.json`, not a skill session. Everything was rerun on copies (`eval/s1-purchase-request/a` and `b`) with a frozen copy of the skill's scripts. `probes/` holds the evaluator's own paths and mutated libraries. `chart` below is `processes/PurchaseRequest/process.fsm.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict a/processes` prints `valid: PurchaseRequest`, no warnings; `cli build` exits 0 (bundle `eae60c9c…`). |
| C2 | 3 | `check.sh a`: exit 0, 12/12 PASS, no `AMBIGUOUS` line. All 6 expected paths, the robustness path included, are covered (table below). |
| C3 | 3 | Each of the five source steps has its state, and finance has no send-back (chart events of `Finance`: `approved`, `rejected`). The threshold is `vars.amount > params.financeThreshold`, default 1000. Declines go to `rejected`, an end the source names. The orderer role is an expert answer. One narrowing is not declared (finding 3). |
| C4 | 3 | Five `asks`, one data decision (`Amount`), no child, no agent, as expected. `ManagerApproval` is a real phase: the review loop, sharing `question`, with declared outputs its leaves write. The edit form shows the question (chart:613) and is pre-filled (chart:639). |
| C5 | 2 | Descriptions are imperatives and events name one fact. Two gaps: `ManagerApproval`'s outcome is false on one of its exits, and `MAPPING.md` "Goals" has no bullet for that composite (finding 2). |
| C6 | 3 | CEL tables only, no code. `cases: ok (6 table leaves, 1045 cases)`. The only loop (`Review`/`Edit`) passes through two people. Sets are plain assignments, no increments. |
| C7 | 3 | All 12 `*.trace.json` are the same in `a` and `b` once run ids are masked, and the same as the traces the folder came with. `children: {}` and `files: {}` everywhere. |
| C8 | 3 | `logs/metrics.json`: 2 `Compile` (validate attempts), 1 `Check`, 77 s machine time, $0.568, 2 agent calls, 1 question round. No rework and no dead end. |
| C9 | n/a | No agent state, so there are no tiers or efforts to list and no "Where this state sits" prompt section to quote. |

## Expected paths

| Expected | Path | a / b |
| --- | --- | --- |
| small, approved, ordered | `ordered` (1000), `as-given` (450) | pass / pass |
| large, both approve, ordered | `amount-above-threshold` (1001) | pass / pass |
| manager rejects | `review-rejected`, declined: `review-rejected-2` | pass / pass |
| finance rejects | `finance-rejected`, declined: `finance-rejected-2` | pass / pass |
| send back, then approve | `edit-edited` (contains it) | pass / pass |
| send back twice, same question, second resubmission unchanged | `edit-edited`, `edit-edited-asked-again` | pass / pass |

The other expectations hold too: the requester's three fields, the manager's three outcomes, finance's two, the order number, no agent and no child process.

## The path checks

Every path pins its `route`, its final `vars` and what its forms showed. The 1000 and 1001 amounts pin `>` against `>=`. No check is vacuous in the `AMBIGUOUS` sense.

The send-back loop is checked weakly, though: both rounds ask `Question 1`, and `why` never changes. Three faults put into copies all passed 12/12, with `routes: ok` and `cases: ok`:

| Copy | Fault | `check.sh` |
| --- | --- | --- |
| `probes/m1` | `Review` keeps the first question and drops later ones | 12/12 PASS |
| `probes/m2` | `Edit` discards the edited `why` | 12/12 PASS |
| `probes/m3` | `Edit`'s form is no longer pre-filled | 12/12 PASS |

No generated path raises the amount above 1000 in an edit, so `Edit` → `Finance` is never run. The library itself is right: the evaluator's paths `raise` (edited from 450 to 1500, then finance), `twoq` (two different questions, the second one shown) and `param` (threshold 100) all pass. They were run with `CHECK_LAYERS=0`, for the reason in finding 5.

## Findings

1. **compiler, medium: generated loop paths cannot catch a stale question, a lost edit or a missing pre-fill.** Evidence: `probes/m1` to `m3` above.
   Fix, in `formalize3/compiler/artifacts.ts`: in the answer builder, change every free-text field and one number on the first pre-filled round, not only the first text (the `edited` flag). In the path writer, add the form's `defaults` to what the path checks. In `formalize3/compiler/routes.ts`, add a path whose rounds ask different questions, beside the "same answers" one, and one where the edit carries a value across a later decision's threshold.
2. **compiler, medium: a phase's outcome is not checked on each of its exits, and is missing from Goals.** chart:236 says "managerVerdict holds the manager's decision on the request as last edited." When the requester gives up in `Edit`, the phase ends with `managerVerdict: "ask"`, `closedBy: "requester"` (`paths/edit-given-up.json`): no decision was made. `MAPPING.md` "Goals" lists only `PurchaseRequest`.
   Fix: in `formalize3/compiler/docs.ts` (`## Goals`), write a bullet per phase with the steps and events that leave it. In `formalize3/writer/GUIDE.md` (**phases**), say that a phase's outcome must hold on every event leaving it, a decline included ("…; else closedBy holds requester").
3. **schema, medium: a form cannot go back to the person who started the run.** The source says a request "goes to the requester again". `Edit` is addressed to the role `requester`, so any holder of that role may edit someone else's request. The departures name this limit for the manager only. The engine can do it: `ctx.form(id, { to })` with an earlier form's `answeredBy` (`README.md:875-884`).
   Fix: add a step field such as `sameActorAs: "Submit"` to `formalize3/model.schema.json`, compile it in `formalize3/compiler/chart.ts`, and explain it in `GUIDE.md` (**form**). Until then, have the guide ask for a departure.
4. **engine, low: `cli sequence` calls a second route into a state a repeat.** `RESULT.md` "Sequence" prints `again: Finance —approved→ Order`, but `Order` runs once: `Finance` and `Amount` both lead to it.
   Fix, in `packages/fsm.process/src/definitions/scopes.ts` (around line 1109): record a transition as `back` only when its target can reach its source, not whenever the target was already seen.
5. **compiler, low: `processes/cases.json` leaves out the parameter its decision examples depend on.** Adding a path with `params: { financeThreshold: 100 }` stops the check before any path runs: `CASE FAILS PurchaseRequest/Amount: case "the model's example of withinThreshold": expected withinThreshold, got aboveThreshold (amount=1000; financeThreshold=100)`.
   Fix, in the compiler's writer of `cases.json`: put the parameters a decision reads, at their defaults, in each of its cases.

There are no `skill` findings and no `FRICTION:` lines to quote: no skill session took place.

## What the model could not express

- **The requester's own manager** (declared as a departure). The review goes to anyone with the role `manager`.
- **The same requester again** (not declared). See finding 3; the engine has the feature, the model schema does not.

Everything else the source asks is expressed.

## Top three changes

1. `formalize3/compiler/artifacts.ts` and `routes.ts`: loop paths with different values per round, checks on `defaults`, and an edit that crosses a threshold (finding 1). This strengthens the checks; it would not have changed this score.
2. `formalize3/writer/GUIDE.md` and `compiler/docs.ts`: phase outcomes that hold on every exit, and a Goals bullet per phase (finding 2). This is the one that would have raised C5.
3. `formalize3/model.schema.json` and `compiler/chart.ts`: address a form to the person who answered an earlier one (finding 3). This improves fidelity; C3 is already at 3.
