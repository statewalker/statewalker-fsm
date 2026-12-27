The f5 run of `s2-incident-runbook` scores **21 / 24**, and **C9 passes**. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 2 }, "total": 21, "C9": "pass" }
```

- **C2:** as delivered, 26 paths pass and the 3 deadline paths do not end, because they wait 15 real minutes. All 3 pass in copies with shortened timers.
- **C7:** both copies gave the same routes, files and instance counts.
- **C8:** 4 compiles, 3 checks, 394 s of machine time without the expert's wait, and $1.09.
- **C9:** the real agents reached `resolved` with one call each. Both agent states are on `normal` / `medium`, which fits their work.

## Three findings that matter most
1. **The paths don't check that the engineer's reason reaches the assistant.** I removed the reason from a copy, and all 26 non-deadline paths still passed. Hiding the diagnosis from the decision form was caught by only 3 of the 26.
2. **A rejected diagnosis can come back unchanged.** This happens when the engineer wrote the diagnosis after the assistant failed, then rejected it. If the assistant wrote it, an unchanged file is correctly refused.
3. **Earlier mitigation notes are lost.** Each round overwrites the last, so after three rounds the postmortem agent saw only the third note.

## What the model could not express
- **Declared departure:** a form can't be limited to the engineer who acknowledged, so either engineer can answer. The engine supports this in handler code (`ctx.form`'s `to`), but the compiler doesn't use it.
- **Engineering manager:** no step reaches them. Escalation only writes `escalation.md`, which is recorded as an assumption.
- **Wrong end, not declared as an assumption:** if the engineer declines to write the postmortem, an incident already confirmed back ends as `escalated`.

## Top three changes to raise the score
Paths are under `formalize3/`.

1. **`model.schema.json`, with `compiler/chart.ts`:** let a form name the earlier step whose answerer must answer it (C3).
2. **`writer/GUIDE.md`:** three additions (C3, C5):
   - keep earlier rounds' notes when a later step reads them;
   - ask the owner where every decline goes;
   - word deadline events with the time as the subject, since the current wording triggers two lint lines on every run.
3. **`compiler/model.ts`:** stop renaming an agent's outcome to the process end. The postmortem agent has to return `resolved` where the model says `drafted` (C5).

Findings 1 and 2 cost no points under the rubric, but I would fix them first. Finding 1 belongs in `compiler/artifacts.ts` and finding 2 in `compiler/chart.ts`.
