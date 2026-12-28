# Evaluation: s1-purchase-request, run l1 (Formalize3)

**Total 21/24.** C9: n/a (no agent states).

The library was compiled from `model.json` at commit `cf36bc71` (`logs/metrics.json`). Everything below was rerun on fresh copies with a frozen copy of the scripts.

One fault matters: a requester who resubmits an edited request unchanged is asked again and never gets back to the manager.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict` prints `valid: PurchaseRequest`, exit 0, no warnings. `cli build` exits 0. |
| C2 | 2 | 5 of the 6 expected paths pass; the robustness path does not (below). |
| C3 | 3 | Every stage, decision, person and end of the source is in the chart. No agent and no child process is invented. |
| C4 | 3 | Four people's steps are `asks`; the threshold is a decision on data; no agent, timer or child is needed. |
| C5 | 2 | `ManagerApproval`'s outcome is false on one of its exits, and one criterion asks more than the source. |
| C6 | 3 | No handlers: the rules are CEL event tables, 18 pairs all reachable, 1021 rule cases ok. The only loop goes through people. |
| C7 | 3 | All 12 paths ran on two fresh homes: same ends, and the 12 traces are byte-identical (steps, visits, variables, forms). No children, no files. |
| C8 | 2 | 4 `Compile`, 3 `Check`, 176 s of machine time, $1.224, 1 question round, no dead end. |

## C2: the expected paths

| expected | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered`, `as-given` | pass |
| large, both approve, ordered | `amount-check-above-threshold` | pass |
| manager rejects | `manager-review-rejected` | pass |
| finance rejects | `finance-review-rejected` | pass |
| sent back once, then approved | `edit-request-edited-once` | pass |
| sent back twice, same question, second resubmission unchanged | none in the session; written by the evaluator | **does not end** |

```
NOT ENDED  x-unchanged-second (expected ordered; it waits on a form: form editRequest (root/EditRequest/editRequest) is open and the path has no answer left for it)
```

`inspect --history` shows step 5 as `reask` at `EditRequest`, visit 3. The cause is the `edited` rule (`processes/PurchaseRequest/process.fsm.json:724`), which requires the item, the purpose or the amount to differ from the last one. With only that clause removed on a copy, the path ends `ordered`.

Four other paths written by the evaluator pass: two send-backs with changes, an edit that takes the amount above 1000 (finance is then asked), 1000.01 euros, and a rejection after an edit.

### Where the rule came from

1. After the first `Fix`, the model took unchanged answers. A generated path `edit-request-edited` (two send-backs, the second answer unchanged) passed: its old output is still in `logs/check/edit-request-edited.txt`, `ended (ordered)`.
2. In review 2, `JudgeProcess` asked that `edited` "also require that the trimmed item, the trimmed purpose or the amount differs" (`logs/review-2-PurchaseRequest.json`).
3. The second `Fix` did so. The two-round path no longer replayed, so the compiler replaced it with `edit-request-edited-once`. `logs/compile.json` has `"problems": []` and `"notes": []`, and RESULT.md does not say that a path was lost.
4. No reader saw that last change: "What the last round sent back was then checked by code only" (RESULT.md).

**Already fixed after this run**, in `03f287f0`. Checked: today's `check-model.sh` refuses this `model.json` with `[cover:PurchaseRequest/EditRequest] given the same answers in a second round, it asks again…`. With the clause removed from the model it prints `model: ok`, the two-round path comes back, and all 12 paths pass.

## C3: fidelity

- The threshold is right at the boundary: 1000 goes to ordering, 1001 to finance.
- The requester sees the question; the manager sees the edited request with the question.
- Declined forms go to the end `rejected` with `rejectedBy`, which the source's last sentence supports. The buyer role is an assumption the expert confirmed.
- The "must differ" rule is stricter than the source. It is counted in C2 and C5, not a third time here.

## C4: primitives and hierarchy

- `ManagerApproval` is a real region (the review and edit loop) with one purpose, a description, an outcome and declared outputs that its leaves write. `question` stays inside it.
- Tiers and efforts, and the "Where this state sits" section of a prompt: not applicable, there are no agent states.

## C5: goals and events

- `ManagerApproval`: "managerVerdict holds the manager's decision on the request as last edited". When the requester gives up in `EditRequest`, the region ends with `managerVerdict: "ask"` and `rejectedBy: "requester"` (trace of `edit-request-given-up`), so there is no decision. The outcome does not mention `rejectedBy`.
- `EditRequest`'s criterion "differs from the one the manager asked about" is not in the source.
- `AmountCheck` has the same sentence as outcome, goal and criterion (lines 747-751). It says when finance must decide, not what each event stands for.
- The rest is good: imperative descriptions, one fact per event, and each source criterion names its proof.

## The path checks

- check.sh reports no `AMBIGUOUS` path among the 12, and no check is vacuous: forms and variables hold real values, and `rejectedBy` separates the rejections.
- `as-given` and `ordered` take the same route and differ only in the amount (350 and 1000), so `as-given` adds little.
- No path resubmits an unchanged edit, takes two rounds, or edits an amount across the threshold. All 12 passing therefore hid the C2 fault.
- `FinanceReview:reask` is reported as unproved by a path. Minor.

## C8: effort

The four compiles follow `Model`, `Answer`, `Fix` 1 and `Fix` 2. `Fix` 1 only added contract criteria (three findings); `Fix` 2 brought in the C2 fault. The driver's log has no `FRICTION:` lines.

## What the model could not express

- **The requester's own manager.** The review goes to the role `manager` (recorded as a departure). This is a limit of the model and compiler, not of the library: a form can be addressed to named actors through a handler's `to` (`packages/fsm.process/README.md:879`), while the compiler writes roles only (`compiler/chart.ts:773`).
- Nothing else the source asks is missing from the library.

## Top three changes

1. **`formalize3/compiler/compile.ts`: never lose a passing path in silence.** `03f287f0` covers a form asked again on unchanged answers. The general case is still worth adding: compare the paths with the previous compile, and report each one that no longer replays, with the reason. Would have raised C2.
2. **`formalize3/compiler/acceptance.ts`: check a phase's outcome on every exit.** Report an exit whose route does not make the outcome true, or whose cells (`rejectedBy`) the outcome does not name; say so in `writer/GUIDE.md` too. Would have raised C5.
3. **`formalize3/writer/GUIDE.md`: a root criterion for each sentence that gives or limits a person's choice**, in the first draft. All three findings of review 1 were such criteria, and they cost a fix round. One compile fewer gives C8 3.

Also worth doing: in `formalize3/processes/Formalize3/prompts/Fix.md`, tell the writer to contest (as a departure) a review finding that narrows what a person may answer beyond the source.

## Note on independence

While tracing the cause I read the git log, where the subject of `2970d13d` gives earlier scores for this scenario ("21, 24"). The scores here rest on the evidence above.
