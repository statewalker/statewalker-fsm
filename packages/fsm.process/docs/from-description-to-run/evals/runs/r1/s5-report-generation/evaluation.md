# Evaluation: s5-report-generation (Formalize3, r1)

**Total 22/24, C9 pass.** All 17 generated paths pass on two fresh copies. Two defects outside those paths end a normal run: one after a change request, one with non-ASCII headings.

Everything was rerun on copies with a frozen copy of the skill's scripts. Probe paths (`pr-*`, `real-loops`) are the evaluator's and are not in this folder.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate` and `validate --strict`: `valid: Report, Section`, no warnings; `build` exits 0. |
| C2 | 3 | Every expected path is there and passes: `approved`; `approve-outline-sent-back`; `section-review-fixes-needed-twice` and `section-review-accepted-as-is`; `final-approval-changes-asked`; `approve-outline-abandoned` and `final-approval-abandoned`. 17 of 17 pass. |
| C3 | 3 | Each stage, person, loop and end of the source is in the chart. `DraftStopped`, `ReviewStopped`, `RecordStop` and `NameFailure` are not in the source; they carry the owner's answer (`logs/expert/r1-answers.txt`) and are marked `(engine)` or `(assumed)`. |
| C4 | 3 | People are `asks`; sections are spawned children joined on `children.all(...)`; results come back through `shared/sections` and `shared/notes`; joining is code; agents have stand-ins and `Write` where they write files. Hierarchy and tiers below. |
| C5 | 2 | Descriptions are imperatives and outcomes checkable. But `NameFailure` sends `checkFailed` described as "The handler wrote failure.md.", and the root outcome leaves out the failure ends. |
| C6 | 2 | The listed rules hold: event tables only, spawn keys fixed per visit (`-v<visit>`), the review loop bounded at 2, agent calls at 3, no forbidden import. But two generated expressions are wrong for ordinary input: Frame's must-change condition and the spawn key (findings 1 and 2). |
| C7 | 3 | Copies `a` and `b`: all 17 traces byte-identical, same child counts (4 sections in the change paths), same `.md` files. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end; 186 s machine time, $1.014, 2 agent calls, 1 question round. The writer's own `kit/check.mjs` runs are not recorded. |
| C9 | pass | `real-approved` ended `approved`. The report answers both questions under the approved headings, with an introduction and conclusion the sections support. Neither review asked for fixes, so no agent loop ran. |

## Extra real-agent run

`real-loops` sent the outline back once, then asked for one sentence in Costs. The outline was revised as asked, only Costs was respawned (3 children), and the sentence is in the section. Then `Frame` was refused three times and the run ended **`checkFailed`** (finding 1).

## Probes with stand-ins

| probe | result |
| --- | --- |
| outline sent back 5 times; 5 rounds of changes | approved |
| both sections named; an unknown section named first | approved; the unknown one is asked again |
| 9 questions | asked again, then approved (the probe's own visit count was wrong, so its line says FAIL) |
| notes left in round 1, section accepted in round 2 | the old notes leave the appendix |
| Frame returns the same text after a change | **checkFailed** |
| Cyrillic questions and headings | **failed** at the spawn |

## Hierarchy and context (C4)

- `Outline` (propose, approve) and `Assembly` (join, frame, assemble) are real phases with one purpose, a description, an outcome and outputs their leaves write (`title`, `sections`, `toWrite`, `changes`; `report.md`).
- `Section` is a process of its own holding the draft and review loop.
- Agents get their context from ancestors: the writer sees the whole outline through `WriteSections`. The prompt's "What to read" repeats the "Inputs" list.

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | yes |
| `Report/Frame` | normal | medium | yes |
| `Section/Draft` | normal | medium | yes |
| `Section/Review` | normal | medium | yes |

"Where this state sits" of `Frame` in the C9 run (`agent.Frame.1.json`; the outline's value is shortened here):

> - Process Report — Take a request for a technical report through an approved outline and reviewed sections to a report the requester approves. Expected outcome: report.md holds the report the requester approved; else the report is abandoned.
> - Inside Report › Assembly — Join the accepted sections under the title, with an introduction, a conclusion and the appendix of remaining notes. Expected outcome: report.md holds the assembled report.
>   - variable `sections` = […] — The outline's sections in order: the question each answers (as the requester wrote it), its heading, and two or three bullet points of what it will say.

## Path checks

- No `AMBIGUOUS` line. Paths differ by `route`, `visits`, `children` and `files`; their `vars` are nearly the same everywhere and tell little.
- `$given` pins each agent's inputs: the respawned Costs gets `changes` and `previous`.
- Two checks are weak: the redone section's text equals the old one, and the outline sent back comes back unchanged.
- Unproved by any path: `WriteSections:childFailed`, `Frame:failed`, `Frame:checkFailed`, `Draft:checkFailed`, `Review:checkFailed`.

## What the model could not express

The model declares no departures. Two limits are not declared:

- Form fields are flat, so the requester types the headings to change instead of picking them.
- For the same reason one `changes` text serves all named sections; each writer must pick out its own part.

Nothing else the source asks for is missing from the library.

## Findings

1. **skill, high.** A correct agent answer ends the run after a requested change. The final approval's `reason` stays in state.reason all the way to Frame (FinalApproval -changesAsked-> WriteSections -> JoinSections -> Frame), and Frame's rule then requires introduction.md or conclusion.md to differ from the last ones (Report/process.fsm.json, Frame `framed`: `state.reason == "" || !has(vars.sentFrame) || files["introduction.md"] != vars.sentFrame ...`). Where they still fit, Frame is refused three times and the run ends checkFailed, losing an approved outline and reviewed sections. Seen with a real agent (extra path real-loops: Frame visits 4, end checkFailed) and reproduced with a stand-in that repeats its text (pr-sameframe).
   - Fix: formalize3/compiler/chart.ts, keptOf/evidenceOf (about lines 236-280) and its use at about line 565: add the must-change condition only to a step that a send-back or its own check enters directly, not to one reached again by a forward route.
2. **skill, high.** Non-ASCII headings fail the run after the outline is approved. The spawn key is `"section-" + slug(item.heading) + ...`; slug keeps Cyrillic letters, and the engine accepts only ASCII keys. Probe pr-cyr: `section-выгоды-v1: "section-выгоды-v1" is not a job key`, end `failed`, no children.
   - Fix: formalize3/compiler/chart.ts:1061: build the key from the item's position (`string(index + 1)`) whenever itemKey is text a person or agent wrote; keep slug for shared paths only.
3. **engine, medium.** `slug` (src/definitions/event-tables.ts:491) returns text that `checkJobKey` (src/core/job-records.ts, KEY = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/) refuses, and neither validate --strict nor the rules layer warns when a spawn key is built from it.
   - Fix: Have the engine encode spawn keys, or make validate warn on a spawn key built from free text.
4. **skill, medium.** The generated stand-ins hide the first finding. Later rounds of Frame get an artificial `Round 2.` marker, so its text always differs. In final-approval-changes-asked the redone Costs section is byte-identical to the first one (`Round 1 of Costs`), so the path proves the re-spawn and its inputs, not that the new text replaces the old.
   - Fix: formalize3/compiler/artifacts.ts (marker at about line 206, defaultRow at about line 281): on a forward re-entry also play a row that repeats the text; put a non-empty `changes` parameter in the redone child's text and check it in report.md.
5. **skill, medium.** An unchanged outline is accepted after the requester sends it back: approve-outline-sent-back plays the same outline three times and passes. listEvidenceOf adds no must-change condition here: wordsOf looks only at string fields of two or more words, `question` is tied by the check, the example heading `Costs` is one word, and `bullets` is a list.
   - Fix: formalize3/compiler/chart.ts, wordsOf/listEvidenceOf: compare the whole list with the one sent back, whatever the example's wording.
6. **skill, medium.** The failure route reuses an engine event name: NameFailure sends `checkFailed`, described as `The handler wrote failure.md.`, so a named section failure and a refused agent answer share one end. The root outcome (`else the report is abandoned`) leaves out the failure ends.
   - Fix: formalize3/writer/GUIDE.md (ends, stops): when a step handles a failure, declare an end of your own with `success: false` and name it in the process outcome; have compiler/model.ts report a step routed to `checkFailed` or `failed`.
7. **skill, low.** The generated real-agent path takes only first answers, so it meets no human loop and missed the first finding.
   - Fix: formalize3/compiler/compile.ts:472-492: also write a real path with one send-back and one change request.
8. **skill, low.** fixRounds, sentDraft, sentFrame and sentFrame2 are set by event rules but declared in no cell of the charts.
   - Fix: formalize3/compiler/chart.ts: emit them as cells of the process.
9. **scenario, low.** The expectations do not say what happens when the introduction still fits after a section changes, nor ask for a non-English brief.
   - Fix: expectations.md: add a real-agent path with one final change, and a brief in another alphabet.

There are no `FRICTION:` lines to quote: the driver writes `LOG.md`.

## Top three changes to the compiler, schema or guide

1. `formalize3/compiler/chart.ts` (keptOf/evidenceOf): no must-change condition on a step reached again by a forward route (C6).
2. `formalize3/compiler/chart.ts:1061`: spawn keys from the item's position, not from free text (C6).
3. `formalize3/writer/GUIDE.md`, with a check in `compiler/model.ts`: a handled failure gets an end of its own, named in the outcome (C5).
