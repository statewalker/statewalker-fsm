The evaluation is finished: I reran everything on fresh copies and wrote `evaluation.md` and `evaluation.json` into the work folder. Nothing else in the repository changed, and I made no commits.

## Scores

```json
{ "scenario": "s5-report-generation", "iteration": "f0",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 2 },
  "total": 22, "C9": "pass" }
```

- **Reruns:** 17 of 17 paths pass on both copies, with the same child counts and final files. The model, compiled at the session's own commit, gives the same library byte for byte.
- **C4 (2):** the primitives are right. The point went on the dissolved Outline phase, `PublishUnreviewed` sitting inside `Writing`, and weak path checks.
- **C8 (2):** 4 compiles, 2 check runs and 1 fix, in 464 s of machine time for $1.94. Full marks allow 3 compiles.
- **C9:** `real-approved` ended `approved` in 38 s, and the report matches its outline. I also ran a real change to one section in a scratch copy. It ended `approved` with one new child and the requested example in place.

## Three findings that matter most

1. **The generated paths miss real faults.** Every section gets the same stand-in text. I broke copies of the library in three ways, and all 17 paths still passed each time:
   - sections joined in reverse order
   - the previous text never passed to the redone section
   - the requested changes never passed to the redone section
2. **A redo tells `Frame` the wrong thing.** After a section change, its prompt says to "fix only what it names, keeping the rest", though the introduction and conclusion should be written anew. In my real run it kept the old text and added one sentence to each file.
3. **The owner is asked about something already answered.** The first answer gave "up to 3 attempts", and the second round then asked about those same retry loops. That round did correct the reviewer's route, but it cost a compile, and `RESULT.md` still lists both questions as open.

## What the model could not express

`RESULT.md` lists no departures, and nothing the source asks for is missing. Some things were lost between the model or the owner's answers and the library:
- **Outline phase:** the model has it, but the compiler dissolved it.
- **Unreviewed sections:** the event `acceptedUnreviewed` is sent as `accepted`, so only the section's note tells the parent it was not reviewed.
- **Agent revisits:** the prompt does not separate "your answer was sent back" from "your inputs changed".
- **One failing section:** the owner said it must not cancel the others. That holds when an agent step fails, but a child that fails outright makes the parent leave `Sections` at once. I read this in the code and did not run it.

## Top three changes to raise the score

All three files are in `formalize3/compiler/`.

| Change | File | Raises |
|---|---|---|
| Make stand-in text differ per section and visit; check section order and what a redone section receives | `artifacts.ts`, `simulate.ts` | C4 |
| Stop asking about loops the owner has answered; ask what follows the last retry in round 1 | `completeness.ts` | C8, 2 to 3 |
| Keep a phase that contains a whole loop, such as Outline | `chart.ts` (`prunePhases`) | C4 |

The `Frame` wording (`artifacts.ts:80`) would not change a score, but it can affect real reports, so I would fix it as well.
