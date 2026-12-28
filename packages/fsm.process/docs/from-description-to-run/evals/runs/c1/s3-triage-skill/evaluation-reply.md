**21 / 24, and C9 passes.** I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }
```

- **C2:** all 83 scripted paths pass on both copies, and all four expected ends run. No path covers a `needs-info` item coming back after the reporter replies. Pull requests, picking from the list and rejection comments have no scripted path either.
- **C4:** the root has 34 children because the compiler removed the write-up phase. The other loss is finding 2 below.
- **C5:** the root outcome promises a reason for stopping, but the `cancelled` end never writes one.
- **C7:** all 83 traces are the same in both copies.
- **C8:** 3 compiles, 2 check runs and no dead end. The writer also ran 15 model checks inside its own calls, which the rule doesn't count.
- **C9:** the session's real-agent path ended `readyForAgent` in about 95 s, with sound files. I added two real runs of my own, one with conflicting labels and one on a pull request; both also ended `readyForAgent`. Eleven agent states, including grilling, have still never been run by a real agent.

## Three findings that matter most
1. **The path generator picks ends the route has already ruled out.** For example, it sets the target to `needs-triage`, then expects `readyForAgent`. This accounts for 36 of the 39 dropped paths, and `RESULT.md` blames the model's examples instead.
2. **Settling a label conflict hides the other label from later steps.** They are told to stop if they see a label they weren't told about, and the leftover one fits that rule. In my conflict run the agent carried on anyway, so this is a contradictory instruction rather than a certain failure.
3. **The run was reported as finished with three high findings still open.** One of them is that a closed `wontfix` item can never be moved to another state.

## What the model could not express
The model declares no departures, and I found nothing in the source that the schema or library clearly cannot hold. The reporter's reply is handled by a new run instead of a wait, and that is recorded with its reason. Two criteria are listed as unproven: not re-asking resolved questions, and asking the reporter specific ones.

## Top three changes to Formalize3
All three are in `formalize3/`:
1. **`compiler/routes.ts`:** only choose an agent outcome whose check can hold on that route (raises C2).
2. **`compiler/chart.ts`, `prunePhases`:** keep a phase whose steps are alternative branches writing one shared result (raises C4).
3. **`writer/GUIDE.md`:** compare an outside system with the value as it was read, never with one a person's answer has overwritten (raises C4).
