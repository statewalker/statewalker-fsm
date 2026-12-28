I scored the session **22/24**. C9 fails on the real-agent path the compiler shipped, though the library itself works with a real agent when the answers are truthful.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "fail" }
```

- **Scripted runs:** all 99 paths pass on both fresh copies, and their 99 traces match once run ids and times are normalised.
- **C4:** the source's "Apply the outcome" stage has no composite.
- **C5:** some outcomes and event descriptions are vague or go unchecked.
- **C8:** 3 compiles, 2 checks and 1 fix, with no dead end. It took 736 s of machine time and cost $2.93.

**C9:** `real-wontfix` was expected to end `wontfix` but ended `stopped`. Its scripted answer says the change is "already implemented", but the fixture really has the bug. The agent for `DraftImplemented` then returned nothing.

I also ran a real path of my own in a copy, answering `ready-for-agent`; it is not scored. It ended `readyForAgent`, with a verified claim, a proper brief and the right labels on the fake tracker. 13 of the 23 agent states, including `Grill`, never ran with a real agent.

## Three findings that matter most
1. **False real-agent path:** the compiler picks this path by agent outcomes only, so the form answers can contradict the fixture.
2. **Lost phase:** the compiler dissolved the writer's `Drafting` phase. The root now has 37 direct children, and 12 drafting, recording and posting agents see only the root's context.
3. **No way back from a false claim:** `DraftImplemented` has one outcome, so the maintainer gets a generic "stopped" report instead of "the change is not there".

## What the model could not express
- **Override "at any time":** it works only where the run waits on a form, or through a new request (recorded as a departure).
- **Waiting for the reporter:** the run ends in `needsInfo`, and a later run picks up the reply (recorded as a departure).
- **PR handling:** it is in the prompts and fixtures, but no path runs a PR. `RESULT.md` does not mention this gap.

## Top three changes
1. **`formalize3/compiler/compile.ts` (`realPath`):** answer forms from their defaults or from what is true in the fixture. This should turn C9 into a pass.
2. **`formalize3/compiler/chart.ts` (`prunePhases`), with `writer/GUIDE.md`:** keep a phase that is a numbered stage of the source. This raises C4.
3. **`formalize3/compiler/model.ts` (`settleFailures`):** use one shared stop state instead of one per agent state, which now makes up 23 of the 62 leaves. This also raises C4.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits. The folder has no `FRICTION:` lines, so the findings quote none.
