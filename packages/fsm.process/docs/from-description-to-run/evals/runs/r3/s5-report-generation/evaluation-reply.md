The session scores 22 / 24, and C9 fails: the first real-agent run ended `stopped` instead of `approved`. Two further real runs ended `approved`, so 2 of 3.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "fail" }
```

All 19 scripted paths pass on both fresh copies, with identical traces, child counts and final files. I also broke the charts in five ways, and each time exactly the two paths that should notice failed.

## Three findings that matter most
1. **An honest unchanged draft stops the whole report (high; C3, C9).**
   - The compiler adds a rule, absent from the source, that a writer sent back must change `section.md` (`processes/Section/process.fsm.json:257`).
   - In the first real run the reviewer wrote "keep the text as it is and invent nothing", and the writer did so. The rule refused that draft and two more, and the run stopped.
   - The source says the section should then be accepted as it is, with its notes. The rule also refused one draft in the second run.
2. **A stopped section's reason never reaches the report (medium; C4).** `stopped` is a fixed text that names no section. It also blames a failed check even when the agent could not work at all.
3. **The example brief can't be answered (medium; C9).** It asks "What do we cache today?" about a private system no agent can see, so real runs are likely to get stuck in the reviewer's fix loop.

## What the model could not express
`RESULT.md` lists no departures, and the model does cover what the source asks. The library still lacks:
- **Which section stopped, and why:** the expert's answer asked for this.
- **The `childFailed` route:** the model sends it to `stopped` with a reason. The compiler deletes that route without a note, so the chart ends `childFailed`, while `RESULT.md` still says it reaches `stopped`.
- **Changes per section:** one text serves all the named sections. This is declared as an assumption and is reasonable.

## Top three changes
Files are under `formalize3/`:
1. **`compiler/chart.ts`** (`keptOf` and where it is used): in a bounded review loop, let an unchanged file through so the round limit decides. Otherwise refuse it once, with its own message.
2. **`compiler/chart.ts` and `model.schema.json`** (`spawn.missing`): name the items whose child stopped, and pass their reason to the parent.
3. **`writer/GUIDE.md`**: require example values a real agent can answer from the inputs, the fixtures or general knowledge.

I wrote only `evaluation.md` and `evaluation.json` in the work folder and made no commits. The `formalize3` folder has uncommitted changes that aren't mine, including in `chart.ts`, so line numbers there may shift.
