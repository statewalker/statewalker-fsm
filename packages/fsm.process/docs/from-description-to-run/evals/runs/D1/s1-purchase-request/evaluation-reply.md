D1 scores **23 / 24** on s1-purchase-request. The generated process is correct: every expected behaviour works when I run it. It loses one point because a path claims to test something it doesn't.

```json
{ "scenario": "s1-purchase-request", "iteration": "D1",
  "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 3, "C5": 3, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "n/a (no agent states)" }
```

All 6 generated paths pass on both fresh copies, with identical traces. C8 rests on 1 validate attempt, 2 check runs and 77 s of machine time.

## Findings that matter most
1. **A generated path doesn't test what it claims (high).** `MAPPING.md` says `edit-request-edited` repeats the edit "with the same answers", but the second edit changes the amount from 450 to 1000. The expected unchanged-resubmission path is therefore missing. The process does handle that case: my own path for it passes.
2. **The compiler refuses a decline's reason (medium).** The owner said the reason for not ordering should ideally be noted. The model lists this as a departure because "a decline carries no fields", which is false for the engine. When I patched the generated chart to read `forms.order.reason`, the reason was recorded.
3. **`compile.ts --check` misses mismatched end names (medium).** It prints `model: ok` for an event `givenUp` sent to the end `rejected`. This caused the writer's only failed check run, and I reproduced it.

## What the model could not express
- **"Their manager":** this is a real gap. The form goes to the manager role, not to that requester's own manager.
- **The reason for not ordering:** this is a compiler limit only, as in finding 2.
- **Library:** it lacks nothing else the source asks for.

## Top three changes to the compiler
All files are under `alternatives/D-compiler/`. Only the first would have raised this score.

1. **`compiler/artifacts.ts`:** keep a repeated round unchanged when a decision's example value is filled in. Also claim "the same answers" in `compiler/routes.ts` only when that is true. This would bring C2 to 3.
2. **`compiler/model.ts`:** report an event sent to an end with a different name, and state the rule in `writer/GUIDE.md`.
3. **`compiler/model.ts` and `compiler/chart.ts`:** let a declined answer read `answer.reason`, and document it in `writer/GUIDE.md` and `model.schema.json`.

`evaluation.md` and `evaluation.json` are in the work folder, with three smaller findings: declines that are never run, unchecked pre-filled form values, and a false loop in `cli sequence`. I changed nothing else in the repository and made no commits.
