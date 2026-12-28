**Total: 22 / 24. C9: pass.** I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }
```

- **Paths (C2):** 26 of the 29 scripted paths pass as delivered. The other three wait on the real 15-minute deadlines, so they print `NOT ENDED`; all three pass on a copy with shortened timers. `RESULT.md` explains this.
- **Reproducible (C7):** two full runs gave identical traces for all 26 paths, and two shortened-timer runs matched for the other three.
- **Real agent (C9):** `real-as-given` ended `resolved`. Both files it wrote fit their outcomes, and the diagnosis marks its guesses as guesses.
- **Agent tiers (C4):** `Diagnose` and `Postmortem` are both `normal` / `medium`, which fits their work.

## The three findings that matter most
1. **Refused agent answers leak (high).** In `write-diagnosis-handed-over`, all three diagnoses are refused. `escalation.md` still gives the manager the refused text as "Diagnosis so far", with no warning. The run's `severity` is also the refused `SEV3`, and the generated path expects that value, so the check passes.
2. **The postmortem's content is never checked (high).** The rule accepts any non-empty file: my probe with a postmortem of just `x` ended `resolved`.
3. **An incident whose service is back can end `escalated` (medium).** This happens when the engineer declines to write the postmortem. The owner was not asked about this case, and it is missing from the assumptions in `RESULT.md`.

## What the model could not express
- **The person who acknowledged:** the model addresses roles, so later engineer forms are open to both engineers, and the message names the right one. This is the only recorded departure.
- **Telling the engineering manager:** nothing sends a notification, so the hand-over is a file, `escalation.md`, recorded as an assumption. Paging is likewise a form; no pager is called.

## Top three changes
All files are under `formalize3/`.
1. **`compiler/chart.ts`, `keepAccepted`:** restore files and process outputs after a refused answer, not only variables that a later step reads. This would raise C6.
2. **`writer/GUIDE.md` and `compiler/completeness.ts`:** require headings or a check for every file an agent writes, and report any that lack both. This would raise C5.
3. **`compiler/completeness.ts`:** ask the owner when a decline turns an already reached goal into a non-success end. C3 is already 3, so this protects the score rather than raising it.
