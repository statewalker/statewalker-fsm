The s5 session scores **23 / 24**, and the real-agent run (C9) passes. I reran everything on fresh copies and wrote `evaluation.md` and `evaluation.json` to the work folder.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Reruns:** all 20 scripted paths pass on both copies, with the same ends, child counts and files. My five extra cases also pass, including 9 questions, 5 outline send-backs and changes to both sections.
- **C5, the lost point:** the compiler-made step `EndSectionFailed` describes a route rather than a goal. The Report outcome also leaves out three possible ends: `checkFailed`, `failed` and `childFailed`.
- **C9:** it ended `approved` with a sound report. Both reviews accepted the first draft, so fix rounds and section redos are tested with stand-ins only.

## The three findings that matter most
1. **The redo paths don't prove the right section is redone (high).** I inverted the rule so that a request for `s2` redid `s1`, and separately blanked the change request. Both redo paths still passed each time. The delivered chart itself is correct.
2. **Nothing tests that review notes reach the writer (medium).** With the notes cut off, both fix-round paths still pass. The checker reports this gap as `NEEDED`, but it is filed as a note, so nobody acts on it.
3. **`RESULT.md` contradicts itself (medium).** It still lists "Today the whole run fails" as an open question, though the owner answered it and the model handles it.

## What the model could not express
The model declares no departures, and nothing the source asks for is missing. One limit goes undeclared: form fields are flat, so the requester writes one change text for all named sections, and each writer must pick out its own part.

## Top three changes
All are under `formalize3/`. Only the second would have raised this score; the other two make the checks and the report more trustworthy.

1. **`compiler/artifacts.ts` and `compiler/simulate.ts`:** check what each agent is given on every path. The uncommitted `$given` work there aims at this; I didn't test it. After recompiling s5, repeat my two redo changes, which should then fail.
2. **`compiler/model.ts:760` and `writer/GUIDE.md`:** give generated end steps a real goal, and have process outcomes cover the engine's own ends.
3. **`compiler/findings.ts`:** close owner questions once they are answered, and treat `NEEDED` as a compiler finding.
