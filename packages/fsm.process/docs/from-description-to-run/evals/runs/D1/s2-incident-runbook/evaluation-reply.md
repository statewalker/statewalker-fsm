The evaluation is finished: D1 scores **16/24, and C9 fails**. The chart follows the source. But when nobody acknowledges the page, the run ends `failed` instead of `escalated`, and none of the generated paths shows it.

```json
{ "scores": { "C1": 3, "C2": 1, "C3": 2, "C4": 2, "C5": 2, "C6": 1, "C7": 3, "C8": 2 }, "total": 16, "C9": "fail" }
```

- **Reruns:** 12 of the 14 generated paths pass, with identical results on two fresh copies. The two `engineer-confirm` paths never end.
- **C9:** the session's real-agent path passes no alert text, so the agent chose SEV2. The path only has an answer for the SEV1 incident commander, so it stalls. With a real SEV1 alert added in a copy, it ends `resolved` and both agents write sound files.

## Three findings that matter most
1. **Escalation is broken.** `Escalate` reads `diagnosis.md`, which doesn't exist if nobody acknowledged, and the engine throws `No such key`. I reproduced it with both timers cut to 2 seconds, and again by declining both pages. Guarding that read fixes both cases. The writer's guide wrongly says an absent file reads as `""`.
2. **SEV2 and SEV3 are never exercised by a passing path.** The compiler changes the stand-in's severity but leaves its sample `diagnosis.md` at SEV1, so the severity check rejects it. With matching samples, both stalled paths pass.
3. **Test paths are dropped silently.** Paths are capped at 14, which removed the only SEV2 postmortem path and the one that would have exposed finding 1. The 15-minute timeouts are never run, and `RESULT.md` doesn't explain why.

## What the model could not express
- **The person who acknowledged:** a form can't be addressed to that one person, only to the role `engineer` (recorded as a departure).
- **A sample alert for tests:** the writer gave `alert` a placeholder default instead, so an incident can now start with no alert text (recorded as a departure).
- **Matching samples per severity:** an outcome has one example, so the file and the severity can't vary together (not recorded).
- **A deadline test with a shortened timer** (not recorded).

The library also lacks something the source asks for: a working escalation when nobody acknowledges.

## Top three changes
All are under `alternatives/D-compiler/`:
1. **`compiler/chart.ts`:** guard reads of optional files in writes, and correct `writer/GUIDE.md` until that is done.
2. **`compiler/artifacts.ts` and `model.schema.json`:** keep each stand-in's file and variables consistent, and add example values for start parameters.
3. **`compiler/routes.ts`:** remove the cap of 14 or report what it drops, and test deadlines with shortened timers.

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository and made no commits.
