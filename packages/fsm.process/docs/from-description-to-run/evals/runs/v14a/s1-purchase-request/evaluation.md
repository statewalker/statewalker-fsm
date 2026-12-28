# Evaluation: s1-purchase-request, v14a (Formalize3)

The checks were rerun on two fresh copies (`a`, `b`, made without `.home` and `logs/check`) under `/tmp/claude-0/s/133118587787/scratchpad/f3-evals/v14a/s1-purchase-request/eval/s1-purchase-request/`, with a frozen copy of the skill's scripts and the repository's CLI. The evaluator's own paths are in `probe/`, its mutated charts in `m-stale/`, `m-const/` and `m-param/`. "Chart" below is `processes/PurchaseRequest/process.fsm.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: PurchaseRequest`, also with `--strict`; `build.txt`: `PurchaseRequest 13753c27…`. No warnings. |
| C2 | 3 | `check.sh a` and `check.sh b`: exit 0, 14/14 PASS each. Every expected end and loop is covered (table below). |
| C3 | 3 | All five numbered sentences and the closing one map to states and ends (`MAPPING.md`), and the chart matches. Finance has no send-back (chart:891-918: `approved`, `rejected`). The orderer role, the orderer's refusal and the requester giving up are carried by the expert's answers; declined forms go to `rejected`, which the source names. |
| C4 | 3 | Five `asks` for people; the amount is a table on data (chart:798, `vars.amount > params.financeThreshold`); no child and no agent, as expected. Hierarchy judged below. |
| C5 | 3 | Descriptions are imperatives, outcomes name cells, each event names one fact. The root's outcome is produced by `Order` (`orderNumber`) and by each rejecting leaf (`rejectedBy`). Two wording nits are in finding 5. |
| C6 | 3 | No code, only CEL event tables; no spawns; the only loop (Manager ↔ Edit) passes through people. `cases: ok (6 table leaves, 540 cases…)`, `routes: ok (18 pairs…)`. |
| C7 | 3 | All 14 `*.trace.json` are byte-identical between `a` and `b` (`cmp`); 14 instances in each, so no children; no files produced. |
| C8 | 3 | `logs/metrics.json`: 3 `Compile` (validate attempts), 2 `Check`, one `Fix`, no dead end; 149 s machine time, 7 agent calls, $1.182, 1 question round. |
| C9 | n/a | No agent states. |

**Total: 24 / 24.** The score rates the process, which is right. The generated tests are weaker than it: see findings 1 and 2.

## Expectations

| Expected | Result |
| --- | --- |
| Requester form (item, reason, amount) | Met: `Request`. |
| Manager: approve, reject, send back with a question | Met: `Manager`; a blank question is asked again. |
| Finance: approve or reject | Met: `Finance`. |
| Order number entry | Met: `Order`; a blank number is asked again. |
| Above 1000 to finance, else straight to ordering | Met: 1001 goes to finance (`amount-large`), 1000 does not (`ordered`); the evaluator's 1000.01 does. |
| Small, approved, ordered | `ordered` |
| Large, approved by both, ordered | `amount-large`, `as-given` |
| Manager rejects | `manager-rejected`, `manager-rejected-2` (declined) |
| Finance rejects | `finance-rejected`, `finance-rejected-2` (declined) |
| Send back once, then approve | Covered inside `edit-edited`, which sends back twice. No session path sends back exactly once; the evaluator's `p-edit-raises-to-large` does, and passes. |
| Send back twice, same question, second resubmission unchanged | `edit-edited`: `Manager:asked, Edit:edited, Manager:asked, Edit:edited, Manager:approved` |
| The requester sees the question | Met: `Your manager asks: Question 1` |
| No agents or sub-processes | Met. |

Evaluator's extra paths, all PASS (run with `CHECK_LAYERS=0`, for the reason in finding 3): two different questions; an edit raising 900 to 1500, with finance approving and with finance rejecting; 1000.01; both resubmissions unchanged; `financeThreshold: 500`.

## Hierarchy, tiers, prompts

- `Review` (Manager, Edit) is the only composite and a real phase: the source's review loop. It has a description, an outcome and declared outputs, and it keeps `question` private. Its children write every output it declares (`item`, `why`, `amount`, `rejectedBy`, `managerVerdict`).
- Agent states with tier and effort: none. No agent job exists, so there is no "Where this state sits" section to quote.

## The path checks

Good: they pin route, visits, the text each form shows, and the final variables, including `orderNumber` and `rejectedBy`. Weak:

- **The question's update is not checked.** Mutation: `Manager` keeps the first question for ever (`has(vars.question) ? vars.question : …`). `check.sh m-stale`: exit 0, 14/14 PASS. Both rounds ask `Question 1`. The evaluator's path with two questions catches it: `FAIL p-two-questions (forms edit#2: nothing containing "Second?"; …)`.
- **The parameter is not checked.** Mutation: `vars.amount > 1000` in place of `params.financeThreshold`. `check.sh m-const`: exit 0, 14/14 PASS. The evaluator's path with 500 catches it (`NOT ENDED`, waiting at `Order`).
- **Two paths have identical checks.** `order-not-placed-2` (declined) and `order-rejected-sets-2` (rejected without a reason) have the same route, visits, forms and vars, and byte-identical traces. No `AMBIGUOUS` line appears because `trace.mjs` skips pairs with the same described route. `as-given` repeats the route of `amount-large` with another amount.

## Expert answers

All three are honoured: `whoOrders` (role `orderer`), `notOrdered` (`Order` → `rejected`, reason in `orderRefusal`), `requesterGivesUp` (`rejectedBy: "requester"`, paths `rejected` and `edit-dropped`).

## What the model could not express

- One recorded departure: "Their manager" is addressed to the role `manager`, not to the one person who manages this requester (chart: `addressee.roles`). `GUIDE.md:18` names this case as a departure. Nothing in the process ties the manager to the requester.
- Nothing else the source asks is missing.

## Findings

1. **skill (Formalize3), high.** The loop path uses the same question in both rounds, so a stale question passes every check. *Fix:* `formalize3/compiler/routes.ts` (the twice-round route) and `compiler/artifacts.ts` (its answers): keep the unchanged-answer path, and add one whose second round gives a different send-back text, pinned in `forms` and `vars`.
2. **skill (Formalize3), medium.** No path sets a parameter away from its default, so a hard-coded 1000 passes. *Fix:* `formalize3/compiler/routes.ts` and `compiler/artifacts.ts`: for a decision comparing with a defaulted parameter, add a path with another value that flips the branch.
3. **skill, medium.** `cases.mjs` applies the first path file's `params` to every case of the process. Adding a valid path with `financeThreshold: 500` gave `RULE CASE FAILS PurchaseRequest/Amount: case "the model's example of small": expected small, got large (amount=1000; financeThreshold=500)`, and no path ran. *Fix:* `formalize3/compiler/compile.ts` (about line 528): write the parameters a branch reads into its case. Tried by hand in `m-param`: 15/15 PASS. Or, in `.claude/skills/fsm-process-from-description/scripts/cases.mjs`, run `cases.json` with the defaults. This must be fixed before finding 2.
4. **skill, low.** Paths with identical checks are not reported. *Fix:* `scripts/trace.mjs`, command `ambiguous`: report pairs whose checks are equal even on the same route. In `compiler/artifacts.ts`, drop such a path or name the answer that sets it apart.
5. **skill (Formalize3), low.** Contract wording: `Review`'s outcome does not mention `rejectedBy`, though the phase can end because the requester gave up; `Amount`'s goal repeats its outcome word for word; the end `rejected` lists only `rejectedBy` in the model, not `orderRefusal`. "Finance … sent nothing back" is marked "finance decides it at Finance", though the chart's shape guarantees it. *Fix:* `formalize3/writer/GUIDE.md` (goal and acceptance, ends), and an "ensured by the chart" kind of proof in `compiler/acceptance.ts`.
6. **skill, low.** `Finance:reask` is reported as `unproved`, though the approval form only takes approve or reject, so it cannot happen. *Fix:* `scripts/routes.mjs`: leave out a re-ask the form's schema excludes.

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver.

## Top three changes to Formalize3

The score is already at its maximum, so none of these would have raised it here. They would make a passing check mean more.

1. `formalize3/compiler/routes.ts` with `compiler/artifacts.ts`: a loop path with different send-back text each round (finding 1).
2. `formalize3/compiler/compile.ts`: parameters pinned in `cases.json`, then a path that varies the parameter, from `routes.ts` and `artifacts.ts` (findings 3 and 2).
3. `formalize3/model.schema.json` with `writer/GUIDE.md:18`: a way to address a person held in a cell or parameter ("their manager"), which would remove the one departure. This depends on the engine's addressee supporting it, which was not checked.
