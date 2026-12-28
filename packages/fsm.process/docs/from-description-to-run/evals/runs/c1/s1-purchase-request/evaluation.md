# Evaluation: s1-purchase-request, c1 (Formalize3)

**Total: 21 / 24. C9: not applicable (no agent states).**

All 12 generated paths pass on two fresh copies. One expected path fails: a request sent back twice with the same question and resubmitted unchanged never reaches the manager again.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict` both print `valid: PurchaseRequest`, with no warning. `cli build` exits 0. |
| C2 | 2 | 5 of the 6 expected paths pass (83%); see the table below. |
| C3 | 3 | Every stage, person, decision and end of the source is in the chart. The buyer role and the ends of a declined form were settled with the expert (`logs/expert/r1-answers.txt`). "Their manager" is a recorded departure. The rule that an edit must change something is counted under C2, not twice. |
| C4 | 3 | See "Primitives and hierarchy". |
| C5 | 2 | `Amount`'s outcome is a routing rule, and its goal and acceptance repeat it word for word (`process.fsm.json:747-751`). Its event descriptions are stilted: "The decision read the amount above financeThreshold." The other descriptions are imperatives with checkable outcomes, and Goals names the source of each end. |
| C6 | 3 | No handlers or TypeScript: each leaf has a CEL event table over its own form, `vars` and `params`. The only loop has a person in it. `cases: ok (6 table leaves, 783 cases)`. The boundary is right: 1000 is `small`, 1001 is `large`. |
| C7 | 3 | The 12 `*.trace.json` files are identical between copies `a` and `b`; the logs differ only in run ids and timings. No children and no files. |
| C8 | 2 | 4 `Compile` and 3 `Check` runs, 170 s of machine time, $1.28, 8 agent calls, 1 question round. It did not give up, but the last fix introduced the C2 failure. |
| C9 | n/a | No agent states. |

### Expected paths

| expectation | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered` | PASS |
| large, approved by both, ordered | `amount-large` | PASS |
| manager rejects | `review-rejected` | PASS |
| finance rejects | `finance-finance-rejected` | PASS |
| sent back once, then approved | `edit-edited-once` | PASS |
| sent back twice with the same question, unchanged the second time | none; written by the evaluator | **NOT ENDED** |

The failing run:

```
NOT ENDED  sendback-twice-unchanged (expected ordered; it waits on a form: form edit (root/Edit/edit) is open and the path has no answer left for it)
    root: PurchaseRequest/ManagerReview/Edit (running, PurchaseRequest)
```

The requester is not trapped outright: the form returns with "Change the request so that it answers your manager's question…", and they can change a field or decline. Two more evaluator paths pass: sent back twice with a change each time, and an edit from 250 to 1500 that then goes to finance.

### Where the failure came from

1. Review round 2 asked that `edited` require a changed field (`logs/review-2-PurchaseRequest.json`), and the writer did so (`process.fsm.json:724`).
2. With only that condition reverted, the failing path ends `ordered`.
3. The compiler does generate this repeat path. Recompiled without the condition, the model gives `edit-edited`: "`Edit` sends `edited` back to `Review` twice, the second round with the same answers". It passes.
4. With the condition, the compiler falls back to `edit-edited-once` and filters out the note about the dropped path (`formalize3/compiler/compile.ts:371-379`). `logs/findings.json` and `RESULT.md` do not mention it.

## Primitives and hierarchy

- People are `asks`, each addressed to a role. The amount is decided by an event table. There are no agents, children or timers, as expected.
- `ManagerReview` is a real phase: review, question, edit, review again. It has a description, an outcome and declared outputs (`item`, `purpose`, `amount`, `managerVerdict`, `stoppedBy`), all written by its leaves. `question` stays inside it.
- The manager sees their earlier question on the second review. The requester sees the question over a pre-filled form.
- Agent tiers, efforts and the "Where this state sits" section do not apply: there is no agent state, so there is no prompt to quote.

## Path checks

- `check.sh` prints no `AMBIGUOUS` line. Paths with the same route are told apart by their variables (`managerVerdict` is `reject` or `unanswered`).
- `as-given` repeats the route of `ordered` with another amount and adds nothing.
- `Finance:reask` is taken by no path, as `check.sh` itself reports.

## RESULT.md against the rerun

The 12 passes, the validation and the sequence diagram are reproduced. Recompiling `model.json` gives an identical library and identical paths. One number differs: `RESULT.md` gives 2331 cases and the rerun 783. I did not find out why; both report `cases: ok`.

## What the model could not express

- **Declared departure:** "their manager". The model addresses the role `manager`, not the manager of this requester.
- **Not declared:** nothing else the source asks for is missing. That an edit must differ from the request before it is a rule the model added, and it is not listed under Assumptions.

## Top three changes

1. **`formalize3/compiler/compile.ts`**: report a dropped repeat path to the writer instead of filtering it out. This would have caught the regression (C2).
2. **`formalize3/writer/GUIDE.md`**, with the same rule in `formalize3/processes/ReviewPart/prompts/JudgeProcess.md`: a form reopened by a person's send-back accepts an unchanged resubmission, and the person who asked judges it (C2).
3. **`formalize3/writer/GUIDE.md` and `formalize3/compiler/acceptance.ts`**: a decision's outcome states a fact for each branch and is not copied into its goal and acceptance (C5).

## Findings

The full list, with severities and fixes, is in `evaluation.json`. There are no `FRICTION:` lines to quote: the driver writes `LOG.md`, and it holds none.
