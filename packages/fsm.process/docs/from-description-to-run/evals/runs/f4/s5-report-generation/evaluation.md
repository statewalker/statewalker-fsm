# Evaluation: s5-report-generation, f4 (Formalize3)

**Total 23 / 24. C9: pass.** All 19 generated paths were rerun on two fresh copies with a frozen copy of the scripts. The library is faithful and sound. The weak point is the generated path checks: three mutations that break something the source asks for still pass.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: Report, Section`, no warnings. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 19 of 19 PASS on both copies. All expected paths are there: `approved`; `approve-outline-sent-back` (twice, not once); `section-review-fixes-needed-twice` and `section-review-accepted-as-is`; `final-approval-changes-asked` (4 Section children); `approve-outline-abandoned` and `final-approval-abandoned`. What the checks miss is below. |
| C3 | 3 | Every stage, person, loop, parallel group and end of the source is in the chart: up to 8 questions (`maxQuestions`), one section per question with 2 or 3 points (checked), 2 fix rounds and then accepted with notes, assembly in outline order, appendix, redo of the named sections only. The technical retries and the ends `technicalFailure` and `incomplete` come from the owner's answers (`logs/expert/`) and are marked `(assumed)`, so they are not inventions. |
| C4 | 3 | See below. |
| C5 | 2 | Descriptions are imperatives and each event states one fact. Some outcomes are false on some exits. `AllAccepted` (`model.json:555`): "Whether every section is accepted is known: failed-sections.md is blank", also when it sends `someFailed`. `Writing` (`model.json:1067`) and `Assembly` (`model.json:262`) state their success although both also exit on `failed` and `checkFailed`. `Outline` (`model.json:252`) excepts only a cancel. |
| C6 | 3 | Only event tables, no hand-written triggers. Spawn keys are fixed per visit (`section-<id>-v<visit>`; seen: `section-2-v1`, `-v2`, `-v3`). Fix rounds stop at 2, retries at `maxRetries` (2), malformed answers at 3 calls in a row. Six outline proposals in a row (five send-backs) still ended `approved`, so the call limit does not build up across the requester's rounds. |
| C7 | 3 | The two copies have the same results, the same number of instances per path, and byte-identical data and shared files. |
| C8 | 3 | `logs/metrics.json`: 3 `Compile`, 1 `Check`, no dead end. The two extra compiles followed the owner's answers. 288 s machine time, $1.35, 3 agent calls, 2 question rounds. |
| C9 | pass | `check.sh <copy> claude real-approved`: `PASS real-approved (approved)`. |

## C4: primitives and hierarchy

- People are `asks`, data decisions are event tables, sections are spawned children, joined files are written by code. The child returns its result through `sections/<id>.md` and `notes/<id>.md` in the shared data.
- `Outline`, `Assembly` and `Writing` are real phases, each with a description, an outcome and declared outputs that their leaves write. `ListFailures`, `AllAccepted` and `ReportFailure` belong with `Sections` but stand loose at the root. That is minor.
- `Outline` also declares `redo` and `changes` as outputs. They belong to the final approval and are only initialised there.

| Agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | good: a short structured text against rules |
| `Report/Frame` | normal | medium | good: writing |
| `Section/Draft` | normal | medium | good: writing |
| `Section/Review` | normal | medium | good: judging against rules |

No state names a vendor's model.

"Where this state sits", from `section-review-fixes-needed-twice`, `root.1/jobs/agent.Draft.2.json` (variables left out):

> - Part of the process Report — Take a request for a technical report from its brief through an approved outline and reviewed sections to an approved report. Expected outcome: report.md holds the report the requester approved; else […]
> - Started by its state Report › Sections — Have every section written and reviewed at the same time, a failing one not stopping the others; after a change request, only the named ones. […]
> - Process Section — Write one section of the report and have it reviewed until it is accepted. […]
> - Inside Section › Writing — Draft the section and have it reviewed, revising until it is accepted or two rounds of fixes are spent. Expected outcome: section.md holds the accepted section, and remainingNotes the reviewer's remaining notes.

The context comes from the ancestors, not from text written by hand. The compiled prompt then repeats every input under "What to read", though "Inputs" already gives its value.

## C9: what the real agents wrote

The outline has one section per question. Both sections cover their points for engineering managers, and invent no cost figures. The introduction and conclusion follow from the sections, and `report.md` is in outline order. Each reviewer accepted at the first review, so the fix loop and the redo were **not** exercised with real agents.

## The path checks

Each change was made to a throwaway copy, and the named paths were rerun:

| Change | Result |
| --- | --- |
| Spawn passes empty `changes` and `previous` | both `final-approval-changes-asked` paths **still pass** |
| Draft does not get `reviewNotes`; the send-back reason is replaced | `section-review-fixes-needed-twice` and `section-review-accepted-as-is` **still pass** |
| Sections joined in reverse order | `approved` and `final-approval-changes-asked` **still pass** |
| `outlineComments` lost at the send-back | caught by both send-back paths |
| `changes` lost at the final approval | caught |

- The unmodified chart does pass these values on: `root.3`'s Draft prompt shows the requested changes and the previous text. The gap is in the checks, not in the process.
- The `forms` checks tell nothing. Each one only looks for the title "From nightly batches to streaming reports", which is the same on every path and every round.
- After an outline is sent back, the stand-in proposes the same outline again, so no path shows a revised one.
- `check.sh` prints no `AMBIGUOUS` line, because routes and visit counts tell the paths apart.
- No path takes `Sections:childFailed`, `Review:failed`, `Draft:checkFailed` or `Review:checkFailed` (`unproved` lines).

## What the model could not express

- **Declared departure:** a run stopped by a technical failure cannot be resumed by the process. The finished sections and `failure.md` are kept.
- **Not declared:** a change request per named section. The form has one list of sections and one text, so each redone section's writer and reviewer get all the changes.
- Nothing else the source asks for is missing from the library.

## Top three changes to the compiler, schema or guide

1. `formalize3/compiler/artifacts.ts` (`defaultRow`): make the stand-ins' text show the redo parameters and the review notes they were given. In `formalize3/compiler/findings.ts`, make a `NEEDED` line a failure. This closes the two biggest gaps in the checks. It strengthens C2's evidence but not its score, which counts passing paths.
2. `formalize3/writer/GUIDE.md`, with a check in `formalize3/compiler/completeness.ts`: an outcome must hold on every event that leaves the step or phase. This is the only change of the three that would raise the score (C5).
3. `formalize3/compiler/simulate.ts`, with an ordered check in the skill's `scripts/trace.mjs`: pin the order of files composed from a list.

## Findings

The full list, with fixes, is in `evaluation.json`. There are no `FRICTION:` lines to quote: the folder has no session log, and the writer's messages in `LOG.md` are empty.
