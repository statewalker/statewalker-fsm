I scored `s7-followup-skill` 21 out of 24. All 51 scripted paths pass on both fresh copies, but the real-agent run (C9) failed. `evaluation.md` and `evaluation.json` are in the work folder.

```json
{ "scenario": "s7-followup-skill", "iteration": "f4",
  "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 21, "C9": "fail" }
```

**Where points were lost**
- **C3:** the rule to file CI flakes reaches only `Fix`. `Revise` and `FixCritical` also wait for CI but never report a flake.
- **C4:** `Prepare` and `Collect` do gathering work on `big`/`high`, inherited from the `session` role.
- **C5:** `Merge.issueMerged` joins two facts, and four states only pass a failure or an end along.

**C9:** `real-as-given` was expected to end `resolved` and ended `waitingOnHuman`, after 815 s and 26 agent calls. The lanes, gate and hand-off worked. The agents stopped because the fake systems contradict each other: pull requests read back as merged while `main` never moves, and npm already serves 1.4.0 before its release. Given that, stopping was right.

## The three findings that matter most
1. **The generated fakes contradict themselves.** Flags are kept per tool, so `npm view` cannot react to `gh pr merge`, and a merge never touches the fake repository.
2. **The paths miss lost data.** I broke three things in turn, and the five relevant paths I ran passed each time:
   - earlier review records dropped
   - the steps for the human never reaching `Park`
   - the human's new branch name ignored
3. **`Park`'s stand-in always posts the same text.** A new package, a 404, a failed publish and unserved versions therefore look identical. No path checks "first publish of" or `npm trust github`.

## What the model could not express
- **Stated departures:** no batches of about seven issues, and no background launch of reviewers and pollers. Both are reasoned.
- **Waiting on outside systems:** there is no polling step, so an agent call stays open for the whole wait.
- **Order between lanes:** "lower layers first" exists only as prompt text. The app lane's `Merge` call stayed open 4 min 39 s waiting for the core lane.
- **Which step failed:** if `Collect`, `Prepare` or `WriteBrief` fails, the report cannot name the step or the reason.

## Three changes that would have raised the score
1. **C4:** in `formalize3/writer/GUIDE.md`, require a tier on each step when a role covers unlike work, with a check in `formalize3/compiler/completeness.ts`.
2. **C3:** in `formalize3/writer/GUIDE.md`, carry an "along the way" rule into every step it applies to.
3. **C5:** in `formalize3/compiler/model.ts` (`relayFailure`), stop adding the three `…Failed` states. In `formalize3/compiler/findings.ts`, send the "joins two facts" lint back to the writer.

To fix C9, start with `formalize3/compiler/artifacts.ts` (the `FAKE` script): share one state file between tools, and make a merge move the fake `main`.
