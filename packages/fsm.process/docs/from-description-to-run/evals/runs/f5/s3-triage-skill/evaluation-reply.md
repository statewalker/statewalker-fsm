The f5 output scores **22 / 24**, and the real-agent run (C9) passes. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "C1": 3, "C2": 3, "C3": 2, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3, "total": 22, "C9": "pass" }
```

- **Reruns:** all 134 scripted paths pass on both copies, with identical traces.
- **C9:** `real-entry-unlabeled-route-for-agent` ended `readyForAgent`. Nine agent states ran once each, and the files they wrote match their outcomes. `Grill`, the agent loop, and 14 other agent states were not run by a real agent.
- **C8:** 2 `Compile`, 1 `Check`, no dead end; 783 s machine time, $2.578.

## Three findings that matter most
1. **An item can become ready-for-agent without its claim being verified (C3).**
   - The maintainer directs "wontfix, already implemented", gets the unusual-transition question, and changes to ready-for-agent. That goes straight to `Route` (`model.json:2356`), skipping `Verify` and `JudgeShape`.
   - The generated path `confirm-unusual-changed` runs exactly this and passes. The f4 evaluation reported the same kind of fault.
2. **`Close` never checks the category (C5).**
   - It checks only that the item is closed as wontfix (`model.json:3295`), while the other steps that set the final roles also compare the category.
   - Three generated paths pass with `enhancement` decided and `bug` read back.
3. **The tests miss the pull request half and hide mismatches.**
   - No path has a PR, and the fake tracker has none.
   - The fake also shows `bug` whatever category is set.
   - All 135 paths start with "Let's look at #42", though in 65 of them `Interpret` reads something else.

## What the model could not express
The model states no departures. In practice:
- **Override "at any time":** it works only at forms or as a new request. The model records this as an assumption.
- **Tracker actions:** each is checked only against what the agent says it read back.
- **Blocked runs:** `blocked.md` cannot name the step that failed or the last refused check.

## Top three changes
1. **`formalize3/compiler/completeness.ts`:** report a value read back but never compared with the decided one, and an end reached by routes that skip a checking step. This targets both lost points.
2. **`formalize3/compiler/routes.ts` and `model.schema.json`:** make one path per variant (issue or PR), and let an outcome's example set the start request.
3. **The fake tracker** (`model.schema.json`, `compiler/artifacts.ts`, `writer/GUIDE.md`): keep a set of labels per item, so real agents can reach the other ends.
