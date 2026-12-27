The session scores **22/24, and C9 passes**. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 3 | 3 | 3 | 2 | 2 | 3 | 3 | **22** | pass |

- **Scripted paths:** all 31 passed on both fresh copies, with the same ends, instance counts and file contents.
- **Real agent:** the run ended `published` in 70 s. It created three issues in dependency order, with real blocker numbers, linked to issue 12. `FindCreated` was not exercised by a real agent.
- **Effort:** 3 compiles, 1 check run, 413 s of machine time and $1.705.

## The three findings that matter most
1. **Refused agent output is reported as fact (high, C6).** When every `FindCreated` answer fails its check, `ReportUnpublished` still reads the refused `created` list. In `find-created-check-failed`, `report.md` lists ticket 02 as created and "Not known to be published: None", so the user would not know to publish it.
2. **Successful runs carry a failure message (high, C5).** The real-agent run ended `published` with `notice` = "Publishing stopped, and which issues were created could not be read…". The writer sets that text in advance because the model cannot set a value on `failed` or `checkFailed`.
3. **Generated path checks miss both defects (medium).**
   - The report check covers only the headings and the notice, so the false report passes.
   - The `vars` checks pin the wrong `notice`.
   - The quiz-loop path asks to split a ticket, but all three drafts are identical.

## What the model could not express
- **Declared departure:** ticket files go to the run's shared data, not the repository's working tree, so someone has to copy the folder.
- **Values on agent failure (not declared):** there is no way to set one, which causes finding 2.
- **"At least one of these fields" in a form (not declared):** answering only "too coarse" in the quiz just asks the question again.
- **Missing from the library:** I found nothing else the source asks for.

## Top three compiler changes
Paths are under `formalize3/`.

1. **`compiler/routes.ts`, plus a rule in `writer/GUIDE.md`:** flag any value an agent returns that is read after that agent's `checkFailed`. This addresses the C6 point.
2. **`model.schema.json` and `compiler/chart.ts`:** allow `set` on `failed` and `checkFailed`. This addresses the C5 point.
3. **`compiler/simulate.ts` and `compiler/artifacts.ts`:** check list data in written files, and make a revised draft differ from the previous one. This would not raise the score by itself, but it would have exposed finding 1.
