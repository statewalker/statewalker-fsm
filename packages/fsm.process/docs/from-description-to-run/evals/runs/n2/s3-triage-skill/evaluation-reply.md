The evaluation is finished. I wrote `evaluation.md` and `evaluation.json` into the work folder, and I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 2 }, "total": 21, "C9": "pass" }
```

- **Reruns:** all 81 scripted paths pass on two fresh copies, and their traces are the same.
- **C9:** the real-agent path ended `forAgent` as expected in 1 min 40 s. The agents reproduced the bug and wrote a sound brief starting with the disclaimer.

## Three findings that matter most
1. **Tests are lost when a generated path goes off its planned route twice.** The compiler counts a route as covered before its replacement path is known to run. So no delivered path takes the pull request branch or the conflicting-roles branch. Both work when I probe them by hand, so the chart is fine and only the tests are missing.
2. **The compiler removed two phases the model had, `Draft` and `Apply`.** It dissolves phases by counting shared cells. The root now has 25 direct states, and the four drafting agents, `Move` and `Close` get only the root as context. This cost the C4 point.
3. **Unusual moves are flagged only on the quick-move route.** On the normal triage route, a closed `wontfix` item can be directed to `ready-for-agent` without being called unusual. `RESULT.md` lists this as open, but it is not in the departures. This cost the C3 point.

## What the model could not express
- **Language limit:** a step's bound counts accepted and refused answers together, so grilling has a declared ceiling of 50 calls.
- **Declared choices, not limits:**
  - The reporter's reply does not itself move the item back to `needs-triage`.
  - Unlabeled items are not first labeled `needs-triage`.
- **Missing but expressible:** the unusual-move flag on the triage route.

I found nothing the source asks for that the library itself lacks.

## Top three changes to Formalize3
1. **`formalize3/compiler/compile.ts`:** count a route as covered only once a kept path takes it. In a scratch copy this gave 85 paths instead of 81 and covered both missing branches. I compiled those paths but did not run them through `check.sh`. It fixes the test gap, but C2 was already 3, so it would not raise the score.
2. **`formalize3/compiler/chart.ts`:** keep a phase that comes from the source and has at least two agent steps. This should raise C4.
3. **`formalize3/writer/GUIDE.md`:** add that a rule about an act holds on every route to that act. This should raise C3.

`RESULT.md` also still lists as open two findings that the final model already fixes: reopening a closed item, and `DraftNotes` reading the recommendation.
