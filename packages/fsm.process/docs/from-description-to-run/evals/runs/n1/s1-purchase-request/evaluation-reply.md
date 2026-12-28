The Formalize3 output for `s1-purchase-request` scores **23 / 24**. All 17 generated paths pass on two fresh copies, and their traces are byte-identical. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scenario": "s1-purchase-request", "iteration": "n1",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "n/a" }
```

- **C5 (2):** the `rejected` event of Review and Finance is described as "did not approve the request". That is also true of a request sent back or left undecided.
- **C8 (3):** there were 3 `Compile` and 3 `Check` runs, 260 s of machine time and $1.721. `logs/tries` also records 5 draft checks inside the writer's own turns, which your scoring rule does not count.
- **C9 (n/a):** the process has no agent states, so there are no tiers, efforts or prompts to judge.

## Three findings that matter most
1. **Some generated path checks prove nothing.** I put six faults into copies of the chart, and four of them passed all 17 paths:
   - Review no longer shows the manager's question.
   - Order no longer shows finance's note.
   - Edit no longer saves the reason.
   - Edit no longer pre-fills its fields.

   For example, the check meant to cover the question looks for "ask", which matches inside "You asked:". The library itself is right on all four points.
2. **The writer's guide contradicts the owner.** `GUIDE.md:41` says an approver who declines the form rejects the request. The owner answered that silence never rejects. This caused two high-severity review findings and had to be corrected in a Fix call.
3. **`RESULT.md` reports a fixed fault as open.** `review.ts:208` collects the open findings of every review round, not just the last.

## What the model could not express
- **"Their manager":** the review goes to the manager role, not to this requester's own manager. This is declared as a departure.
- **"Goes to the requester again":** Edit goes to anyone with the requester role, not to the person who asked. This is not declared. The engine can address a named person, but the model cannot.
- **Anything else:** the source asks for nothing more that the library lacks.

The 1000 euro limit is a declared choice, not a gap in the model, but it carries a risk. It is a start parameter, and the requester starts the run. In my rerun, a 3000 euro request started with a limit of 5000 was ordered without finance.

## Top three changes
Only the first would have raised the score; the other two improve the checks and the fidelity.

1. **`formalize3/writer/GUIDE.md` (lines 41 and 55):** make an approver's decline ask again unless the source or owner says otherwise, and describe a plain reject as "rejected".
2. **`formalize3/compiler/simulate.ts` (317–336) and `compiler/artifacts.ts`:** match whole words, check the values each message names, use different sample text per step, and edit every free-text field.
3. **`formalize3/model.schema.json`, with `compiler/chart.ts`:** let a form be addressed to a particular person, such as whoever started the run.
