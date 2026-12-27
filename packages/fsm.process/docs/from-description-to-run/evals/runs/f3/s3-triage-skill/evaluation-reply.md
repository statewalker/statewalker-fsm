The f3 run of `s3-triage-skill` scores **21 out of 24**, and the real-agent check (C9) passes.

```json
{ "scenario": "s3-triage-skill", "iteration": "f3",
  "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 21, "C9": "pass" }
```

- **Reruns:** all 92 scripted paths passed on both fresh copies. Their traces are identical once home paths, ids and times are normalised.
- **C9:** `real-as-given` ended `applied` in 1 min 22 s. Eight agent states ran, and the brief, labels and read-back were correct. The path has no agent loop. `Grill`, `CloseItem`, `RecordRejection`, both list states and the other drafts were not run by a real agent.

## The three findings that matter most
1. **Wrong labels still end as `applied`.** The labels read back from the tracker are never compared with the ones the maintainer settled. 9 of the 25 `applied` paths expect labels that contradict the settled role or category, such as `ready-for-human` settled but `ready-for-agent` read back. The compiler forces this: when I added the comparison to a scratch copy of the model, it could no longer generate paths for four of the drafting steps.
2. **The compiler corrupts a prompt.** `CloseItem`'s event `itemClosed` is renamed to `applied`, and the rename also hits the variable of the same name. The prompt now says "whether it is closed in applied".
3. **The outcome is hidden from the caller.** Ready-for-agent, ready-for-human, needs-info, needs-triage and wontfix all share the end `applied`. Its only output is the prose file `record.md`.

Coverage is also thin around pull requests and closing. No path uses a pull request, and the fake `gh` cannot close an issue, so a real agent could not finish a wontfix.

## What the model could not express
- **Declared – label comparison:** the check in finding 1. This is a compiler limit, not a library one.
- **Declared – override at any time:** the model only has a cancel. The maintainer must change the state in a form or start a new request.
- **Not declared – outside skills:** `Grill` needs the "grilling" and "domain-modeling" skills, and `RESULT.md` does not say so.
- **Library gap – tracker calls:** code cannot call the issue tracker, so agents do it through `gh`.

## Top three changes
All three files are in `formalize3/compiler/`:
1. **`artifacts.ts`, with `simulate.ts`:** derive a stand-in's outputs from the settled values its check compares them with, then remove the departure.
2. **`model.ts:800-804`:** when renaming an event, leave alone any word that is also a variable or file of that step.
3. **`completeness.ts`:** report an end that hides which outcome was settled, and a fake that lacks an action the prompts ask for.

I wrote `evaluation.md` and `evaluation.json` to the work folder, with all 11 findings, the tier table and the quoted prompt. I changed nothing else in the repository and made no commits. Because this run came from Formalize3, some findings use the targets `compiler` and `model`, which `criteria.md` does not list.
