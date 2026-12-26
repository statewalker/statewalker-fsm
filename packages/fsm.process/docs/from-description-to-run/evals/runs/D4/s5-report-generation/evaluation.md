# Evaluation: s5-report-generation, run D4 (alternative D, the compiler)

Total **22 / 24**. C9 **pass**. Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`. `cli validate --strict processes`: `valid: Report, Section`, no warning. |
| C2 | 3 | Every expected path exists and passes on both copies: happy (`approved`), outline sent back (`approve-outline-outline-sent-back`, twice), two fix rounds (`section-fix-rounds`), final changes to one section (`match-sections-sections-found`, twice), cancel at the outline (`approve-outline-abandoned`) and at the final approval (`final-approval-abandoned`). 12 of 12 scripted paths pass. |
| C3 | 2 | Every stage, person, decision, loop and end of the source is in the chart. One point off: the owner's answer ("it should say which section failed and why") is not carried out, and `MAPPING.md` lists two ends the chart does not have. See "The failure route". |
| C4 | 3 | People are `asks`; sections are spawned children; assembly is code; agents have prompts, tools, tiers and stand-ins; results return through shared data. |
| C5 | 2 | Descriptions are imperatives and events name one fact. Two outcomes are false on the failure route: `Section` ("the end says which") and `WriteSections` ("failedSections names each section that could not be written and why"). |
| C6 | 3 | CEL tables only, no hand-written trigger. Spawn key `"section-" + slug(heading) + "-v" + state.visit`; `skipIf` spares accepted sections not in `redoSections`; `fixRounds` bounded at 2; malformed answers at 3 calls. The wrong failure reason is charged to C3 and C5, not here. |
| C7 | 3 | Copies a and b: same check output (timings aside), identical traces for all 12 paths, same instance directories and same checksum over the final `.md` files. |
| C8 | 3 | From `LOG.md`: 2 `compile.ts --check` runs, 3 writer `check.sh` runs, 240 s machine time (252 s wall less 12 s expert wait), $2.05, no dead end. |
| C9 | pass | `check.sh c9 claude real-approved`: `PASS real-approved (approved)`. |

## Expectations

| expectation | met | where |
| --- | --- | --- |
| Brief form, at most 8 questions | yes | `Brief`, then `CountQuestions` (`maxQuestions`, default 8). A probe with 3 questions and a limit of 2 went back to `Brief`. |
| Outline agent and approval loop, reason passed back | yes | `outlineSentBack` sets `outlineComments` and `reason`; both are in the second prompt |
| One child per section, in parallel; Draft and Review bounded to two fix rounds, notes kept | yes | `WriteSections` spawns `Section`; `acceptedAsIs` at `fixRounds >= 2` sets `remainingNotes`; `Publish` writes `sections/` and `notes/` to shared data |
| Assembly in outline order, introduction and conclusion, appendix | yes | `JoinSections`, `Frame`, `Compose`. The report of `section-fix-rounds` ends with the appendix and both sections' notes |
| Only named sections re-spawned, new keys | yes | `match-sections-sections-found`: 4 children = 2 + 1 + 1; `root.3` and `root.4` are both "Running costs", with `changes` and `currentText` filled |
| Ends approved and abandoned | yes | plus `incomplete` (owner's answer) and the engine's `checkFailed`, `failed`, `childFailed` |

## The failure route

The owner answered that a section that cannot be written stops the run as `incomplete`, saying "which section failed and why". The model routes `failed` and `checkFailed` of `Draft` to `notDrafted`, and of `Review` to `notReviewed`. The compiler reports the renames ("Section/Draft: checkFailed → the end notDrafted: sent as notDrafted", `logs/phases.txt`), but the chart still sends `checkFailed` and `failed`: neither `notDrafted` nor `notReviewed` occurs in `processes/Section/process.fsm.json`. `MAPPING.md:110-111` says so itself: "Reached from no step".

I probed it with changed stand-in rows for the section "Running costs":

| probe | end | result |
| --- | --- | --- |
| writer malformed 3 times | `incomplete` | `incomplete.md` says "Running costs: **the reviewer** gave no usable review". Wrong: the writer failed |
| reviewer malformed 3 times | `incomplete` | right, but only because this text is the fallback for every end |
| writer throws, or returns no output | `childFailed` | no `incomplete.md`; the section is not named |
| reviewer returns no output | `childFailed` | the same |

The compiler generated a path for this route (`incomplete`), could not make it fail a section, and dropped it: "NOT ENDED incomplete … waits on nothing: Report/FinalApproval" (`logs/speculative.txt`). The check still ended `check: ok`. The writer said the route was untested, but not that it was wrong.

## C4: hierarchy, context, tiers

- One composite, `Assemble` (JoinSections, Frame, Compose): a real phase with a description, an outcome and the declared output `report.md`, written by `Compose`. `Section` is a real per-item process.
- The writer first modelled an `Outline` phase and removed it because "the compiler dissolves" it (`logs/d/fix-transcript.txt`). The outline loop sits flat under `Report`, so its prompt shows only the root's context. Acceptable.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | yes: writing |
| `Report/Assemble/Frame` | normal | medium | yes: writing |
| `Section/Draft` | normal | medium | yes: writing |
| `Section/Review` | normal | medium | yes: judging against rules |

No state has a vendor's `agent.model`.

"Where this state sits", `agent.Draft.2.json` of `root.1` in `section-fix-rounds` (variable list shortened):

> - Part of the process Report — Take a request for a technical report through an approved outline and reviewed sections to an approved report. Expected outcome: report.md holds the report the requester approved; else the requester abandoned it, or a section could not be written.
> - Started by its state Report › WriteSections — Write every section at the same time; after a request for changes, only the named ones. Expected outcome: Every section's accepted text is in the shared data, sections/<heading>.md, with its remaining notes in notes/<heading>.md. Else failedSections names each section that could not be written and why.
>   - variable `sections` = [{"heading":"What it replaces", …}]
> - Process Section — Write one section of the report and have it reviewed until it is accepted. …

Context comes from the hierarchy and declared inputs, with values. One prompt is ambiguous on a redo: `Draft.md` says both "When currentText is not empty, start from it" and "When reviewNotes is set, read section.md and revise it". In a redo's fix round both hold, so a writer could restart from the old text and lose its revision. No path covers this.

## C9: the real-agent run

8 agent calls. The outline had 2 sections. `root.1` went Draft → Review (`fixesNeeded`) → Draft → Review (`sectionPassed`); `root.2` was accepted at once. `report.md` has the title, introduction, both sections in outline order and conclusion. It has no appendix, rightly, since both notes files are empty. The redo and exhausted-rounds routes were not run with real agents.

## Path checks

No `AMBIGUOUS` line on either copy. The checks pin routes and visit counts, but not the data that makes a path distinct. I changed the library in four ways and reran all 12 paths each time:

| mutation | result |
| --- | --- |
| fix-round bound 2 → 1 | caught: `section-fix-rounds` FAIL |
| appendix removed from `Compose` | **not caught: 12 of 12 pass** |
| `skipIf` removed (every section written again) | **not caught: 12 of 12 pass** |
| `reason` removed from `outlineSentBack` | **not caught: 12 of 12 pass** (`outlineComments` still carries the comment) |

- `forms` and `files` hold the same title and headings on every approved path, so they distinguish none of them.
- `match-sections-sections-found` has no `children` count, the one check that would show that only the named section is written again.
- The stand-in outline is the same in all three visits of the sent-back path.
- Untaken pairs: 9 of 29 in `Report`, 5 of 11 in `Section`. They include `tooManyQuestions` and `sectionUnknown`; both work in my probes.
- In both probes the reopened form does not say why. `finalApproval#2` shows the same text as `#1`, though the log holds "The report has no section named: Nope".

## What the model could not express

`RESULT.md` declares no departure, and nothing the source asks is missing from the library. Two things the model states are not in the compiled library:

- a child ending under its own name when its agent fails or runs out of calls (`notDrafted`, `notReviewed`);
- the reason a decision gives for reopening a form, which `GUIDE.md` says the form shows.

## Top three changes

1. `compiler/chart.ts` and `compiler/model.ts`: make `checkFailed → <end>` leave the process under that end's name (`rounds.onExhausted` is always `"checkFailed"`), and refuse in `--check` a `failed → <end>` the engine cannot rename. Also refuse a declared end no step reaches.
2. `compiler/artifacts.ts`: for a `missing` route, give the first child malformed rows instead of the default ones, so `incomplete` runs. `check.sh`: when the dropped path was the only one to a declared end, report a finding, not `check: ok`.
3. `compiler/simulate.ts` and `compiler/artifacts.ts`: simulate the shared data the children write, so a redo keeps its `children` count and the appendix is checked in `report.md`.

## Findings

See `evaluation.json`. There are no `FRICTION:` lines in this kind of run; findings quote the driver's logs instead.

Limits: the C9 path was run once. To compare format I opened run D3's evaluation of this scenario after my own reruns, probes and mutations; no measurement here comes from it.
