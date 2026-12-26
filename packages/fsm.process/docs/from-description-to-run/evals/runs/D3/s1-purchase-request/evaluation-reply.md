**D3 / s1-purchase-request scores 23 out of 24. C9 does not apply, because the process has no agent states.**

```json
{ "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }
```

- **Rerun:** all 8 paths pass on both fresh copies with matching traces, and every expected path is covered. Recompiling `model.json` gives identical processes, paths and `MAPPING.md`.
- **Extra probes:** I ran six more cases, including an edit that raises the amount above 1000 euros and a blank question. All ended as they should. One printed FAIL only because I had set the wrong visit count in my own path.
- **Effort:** one validate run and one check run, both clean, with 72 s of machine time and a cost of $1.02.

## Three findings that matter most
1. **The generated paths miss a lost edit.** I stopped the edit form saving `why`, then separately removed its pre-filled values. Both times all 8 paths and the rule cases still passed. The delivered chart is correct; its checks are weak here.
2. **Two outcomes are not checkable facts (the C5 point).** `ManagerReview` says a question is recorded, which is false when the manager approves or rejects. It and `FinanceReview` also name a verdict that no cell holds. Nothing reports either problem.
3. **A form can't be addressed to one person.** "Their manager" became the role `manager`.

## What the model could not express
The only departure is "their manager". The engine can limit a form to one known person, but the model has no field for it. The source also doesn't say how to find the requester's manager. Nothing else the source asks for is missing.

## Top three changes to D
Only the second would have raised this score:
1. **`compiler/artifacts.ts` (line 135):** change every pre-filled field on the first edit, and check the pre-filled values when the form opens.
2. **`writer/GUIDE.md`, with a lint in `compiler/model.ts`:** an outcome must hold on every route out of its step ("when …" for facts only some answers produce), and name the cell or event that shows it.
3. **`model.schema.json` and `compiler/chart.ts`:** add an optional `to` on form steps, naming the one person who may answer.

Two smaller findings are in the evaluation: `RESULT.md` lists no assumptions although the orderer role rests on one, and `check.sh` can say "waits on nothing" while a form is open.

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository, and made no commits.
