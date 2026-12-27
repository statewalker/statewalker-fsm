**s3-triage-skill, f4 (Formalize3): 23 / 24, C9 pass.** I wrote `evaluation.md` and `evaluation.json` into the work folder; nothing else in the repository changed and I made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 3, "C5": 3, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Reruns:** all 78 scripted paths passed on both copies, and their traces were identical.
- **C9:** seven agent states ran on the session's real-agent path, and it ended `readyForAgent` as expected. The agents reproduced the bug, wrote a sound brief, and made one comment and one label change. The other 16 agent states, including `Grill`, were not run by a real agent.
- **C8:** 3 `Compile`, 2 `Check`, no dead end; 844 s of machine time and $3.24.

## Three findings that matter most
The skill was not used here and the log has no `FRICTION:` lines, so none of these targets the skill itself.

1. **An item can reach ready-for-agent unverified (the C3 point).**
   - If the maintainer directs "already implemented" on an item that already has an outcome, then refuses the unusual transition, the run goes to `Settling` and never passes `Verify`.
   - I reproduced this through grilling to `readyForAgent` with no `verification.md`.
2. **The compiler dropped 48 generated paths as mere notes.**
   - `RESULT.md` still says no finding is open.
   - Most are agent-failure paths, but one is the loop that hides finding 1. That loop runs fine when I write its path by hand.
3. **The pull request half is never run.** All 58 paths that check the item's kind expect an issue, and the fake tracker has no pull request.

## What the model could not express
- **Override "at any time":** it works only at forms or as a new request, not while an agent works. This is the one departure the model states.
- **Tracker actions:** code cannot call the tracker, so each action is an agent step, checked only against what that agent returns.
- **Failure reasons:** when a step fails or runs out of attempts, `failure.md` says only "The step gave no valid result."
- **Reporter's reply:** `needs-info` ends the run and a later request resumes it. That was the expert's answer, not a limit of the model.

## Top three compiler changes
All files are under `formalize3/`. Only the second targets the lost point directly; the first would have exposed it, and the third strengthens the evidence without changing a score.

1. **`compiler/routes.ts` (`toEnd`) and `compiler/simulate.ts:448`:** complete each route along the branch the data actually selects, and report an uncovered route as a finding.
2. **`compiler/completeness.ts`, plus a rule in `writer/GUIDE.md`:** report any form that shows a file or value no step has written on some route into it.
3. **`writer/GUIDE.md` and `compiler/routes.ts`:** require one fake item and one path for each kind of item, so the pull request branch runs.
