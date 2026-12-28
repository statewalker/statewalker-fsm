I reran everything on fresh copies: the total is **22/24, and C9 passes**. `evaluation.md` and `evaluation.json` are in the work folder; nothing else in the repository changed.

```json
{ "scenario": "s3-triage-skill", "iteration": "e0a",
  "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 },
  "total": 22, "C9": "pass" }
```

- **Scripted paths:** 103 of 103 pass on both copies, and the traces are identical once the copy's own path is normalised.
- **Real agent:** `real-as-given` ended `readyForAgent` as expected, in 68 s with 7 agent calls. The agents reproduced the bug and wrote a sound brief. They posted it with the disclaimer, set both labels and read them back. The other 13 agent states were not run by a real agent.
- **Effort (C8):** 2 compiles, 1 check, 645 s of machine time and $2.83. The log does not count checks the writer ran inside its own calls.

## Three findings that matter most
1. **The compiler removed a real phase (C4).** The model grouped the source's step 5, "Apply the outcome", as a phase. The compiler dissolved it because "it shares 3 cell(s) inside while 9 cross it". That leaves 34 leaves directly under the root, and the drafting agents lose their stage's context.
2. **Pull requests are never exercised.** PR rules are in the prompts, but no path or stand-in row has a PR, and the fake tracker holds none.
3. **A source transition was put out of scope (C3).** The source says `needs-info` returns to `needs-triage` once the reporter replies. The next run does find the reply, but nothing sets that role.

## What the model could not express
`RESULT.md` says "Departures: None", but I found these gaps:
- **Reporter's reply:** waiting for it, and the move back to `needs-triage`, are left out.
- **External skills:** "grilling" and "domain-modeling" are named in a prompt, but nothing provides them. There is no fallback, and the gap is not declared.
- **Outcomes that depend on a settled value:** the path generator could not plan these, so the writer added `KeepInTriage`, a near copy of `ApplyRole`. It still dropped 24 paths.
- **PR items:** the model can hold them, but its examples and fakes never do.

## Top three changes
All are under `packages/fsm.process/docs/from-description-to-run/formalize3/`.
1. **`compiler/chart.ts` (`prunePhases`):** keep a phase that is a stage of the source and makes one result, or send the dissolution to the writer as a finding. This would raise C4.
2. **`writer/GUIDE.md` (`outOfScope`), with a check in `compiler/completeness.ts`:** a transition the source states must become a wait, a step on re-entry or a departure. This would raise C3.
3. **`compiler/routes.ts` and `compiler/simulate.ts`:** solve agent outcomes against values already settled, and make a path for each value of a field such as `itemKind`. This removes the need for the duplicated apply step (C4) and would cover PRs.
