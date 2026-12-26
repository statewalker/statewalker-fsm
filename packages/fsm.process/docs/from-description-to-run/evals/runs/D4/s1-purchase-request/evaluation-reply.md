D4 scores 23 out of 24 on `s1-purchase-request`. All 8 generated paths pass on two fresh copies with identical traces, and every expectation is met, including the unchanged second edit.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "n/a" }
```

C9 doesn't apply because the process has no agent states. For the same reason there are no tiers to judge and no agent prompt to quote. There are no `FRICTION:` lines to quote either, as this was not a skill session.

## Three findings that matter most

1. **The writer isn't told that a decline can carry a reason.** It recorded a departure saying this is impossible, and dropped the owner's wish for a short reason. The compiler already supports it (`chart.ts:123`). I added a reason to a copy of the model; it compiled and the reason was recorded.
2. **`AmountCheck`'s outcome restates its routing.** It says the request "goes to finance; any other to the order" instead of stating a fact that can be checked. This is the one lost point (C5).
3. **The generated form checks have gaps.** When I removed the edit form's pre-filled values, all 8 paths still passed. The checks for "ask" and "approve" match the form's fixed words ("Your manager asks", "The manager approved"), not data.

## What the model could not express

- **"Their manager":** the review goes to the manager role, not to that requester's own manager. This is a real limit, and the run records it.
- **A reason for a decline:** recorded as a limit, but it isn't one (finding 1).
- **Anything else:** the source asks for nothing more that the library lacks.

## Top three changes

Only the first would have raised this score; the other two improve the result or its tests. Files are under `alternatives/D-compiler/`.

1. **`writer/GUIDE.md`:** require a decision's outcome to be a fact, not a route, and add a check for it in `compiler/model.ts`. This would take C5 from 2 to 3.
2. **`writer/GUIDE.md` and `model.schema.json`:** document `answer.reason` on a declined answer, with an example.
3. **`compiler/simulate.ts`:** check pre-filled values, and ignore matches on a form's fixed text.

Four low-severity findings are in the evaluation. The main one is that no generated path covers asking a form again after an incomplete answer, or an edit that moves the amount across the threshold. My own probes of both pass.

I wrote `evaluation.md` and `evaluation.json` to the D4 work folder, changed nothing else in the repository and made no commits.
