# Evaluation: fz8d / s5-report-generation (Formalize export, style tables, grouping deep)

Rerun with the frozen snapshot `frozen-fz8`: `FSM_CLI=<frozen-fz8>/packages/fsm.process/scripts/cli.mjs` and a copy of its `check.sh`. Two fresh copies `a` and `b` are in `fzi/fz8d/s5-report-generation/eval/s5-report-generation/`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a` and `check.sh b`: `validate: ok; build: ok`, with no warning and no mapping-lint line. |
| C2 | 3 | Both copies: 14/14 scripted paths `PASS`: approved, bound-propose-outline, cancel-outline, cancel-report, decline-give-brief, framing-never-formed, invalid-answers, notes-kept, outline-never-formed, same-outline-comment, same-section-change, sendback-assemble-report, sendback-propose-outline, writer-fails. No `AMBIGUOUS` line. Expectations covered: a plain happy path (`approved`: each form once, `children {"SectionWriting": 2}`); outline sent back once (`invalid-answers`, `same-outline-comment`); two fix rounds kept with notes (`notes-kept`: `JudgeSection:sentBack` ×2 then `sectionAccepted`, `shared/sections/s1.notes.md` checked); final changes to one section (`invalid-answers`: `changesAsked`, `children 3` = 2+1; `same-section-change`: 4); cancel at the outline (`cancel-outline`) and at the report (`cancel-report`). |
| C3 | 3 | MAPPING.md quotes every stage. The brief checks at least one question and `maxQuestions` 8. The outline is an agent state plus an approval loop with comments. Sections: one child each, with the reviewer an agent and `JudgeSection` (CEL) routing on the verdict and `fixRounds` up to `maxFixRounds`; notes go to `sections/<id>.notes.md`. Step 4: an agent writes the introduction and conclusion, and `FinishingCompose` joins the sections in outline order with an appendix. A change request re-spawns only the named sections (`skipIf` plus key `"section-" + item.id + "-v" + string(state.visit)`). The decline at the brief is said to be beyond the source. Nothing is invented. |
| C4 | 2 | Primitives are right: three `asks`, CEL rules, a `spawn.forEach` with `skipIf`/`into` and a join, results back through shared files, and four agent states with prompts, stand-ins and `Write`. Tiers: ProposeOutline, AssembleReport, DraftSection and ReviewSection are all `normal`/`medium` (a fit; no `agent.model`). Child context is fixed: the section writer sees `subject`, `audience`, `heading`, `bullets` with values. **Hierarchy, the lost point:** (1) `Writing` is a composite with one child (WriteSections), a group for its own sake. Validate had to send it back for declaring no outputs (root history: `sendBack: composite Writing declares no outputs`). (2) The deep levels get mechanical names: `FinishingAssembly` and `FinishingCompose`. `AssembleReport` is the agent that writes only the introduction and conclusion (event `framed`), while the actual assembly is `FinishingCompose`. (3) The child process `SectionWriting` declares no outputs, so nothing flows up from it formally; the parent reads `shared` by convention. Structure: root 3 (Planning 2 ⊃ AgreeOutline 2; Writing 1; Finishing 2 ⊃ FinishingAssembly 2). Root depth 3; child SectionWriting depth 2 (DraftSection + SectionReview(ReviewSection, JudgeSection)). |
| C5 | 3 | Descriptions are imperatives and outcomes are checkable ("report.md holds the assembled report"; "The section is accepted when the verdict is accept or maxFixRounds rounds of fixes are done, with its text in sections/<id>.md …"). Each event names one fact. Nit: `Finishing`'s outcome "The assembled report has the requester's verdict" is weak. |
| C6 | 3 | `logs/code-size.json`: `codeLines` 0, 17 CEL rules, 1 spawn, 3 writes. Fixed spawn keys. The loops without a person are bounded (`rounds.max` 3, `maxFixRounds`). |
| C7 | 3 | `a` and `b`: the same `PASS` lines. Route and visits lines are identical (same md5). All 96 final data and shared files are identical by hash. |
| C8 | 2 | `logs/metrics.json`: 24 agent calls and `reworkCalls` 4. The history shows a WritePhase revise (root.8: `JudgeSection.accepted: to "PublishSection" is neither …`), the Validate send-back of `Writing` (which re-ran one phase's detail, root.10), and a Verify `toPaths` for `AMBIGUOUS sendback-propose-outline`. Verify took 2 rounds. Machine time is 1993 s wall less 23 s expert wait = 1970 s (32.8 min), costing $5.58. **The dead end is in Paths/WritePaths call 1, 1128 s (18.8 min, near its 20 min timeout).** The agent ran its own paths three times (13:38→13:44→13:49→13:55, about 5–6 min per check) chasing "stand-in rows not matching on the `brief` object". Without it the run is about 15 min, as in fz8. |
| C9 | pass | `check.sh a claude real-changes` printed `PASS real-changes (approved)` in 77 s. It made 10 real calls (ProposeOutline ×2, DraftSection ×3, ReviewSection ×3, AssembleReport ×2), on sonnet-5-6 at normal/medium. The revised outline put cost first as the comment asked ("## What it costs to buy and keep a solar pump" is the first section). The change "s1: add a short worked example with round numbers" re-spawned only s1 (instance `root.3`), and report.md gained "### A worked example". Both reviewers accepted, so the notes files are empty and there is no appendix. |

**Total: 22 / 24. C9: pass.**

## Where this state sits (DraftSection, scripted path `approved`)

> - Started by its state TechnicalReport › Writing › WriteSections — Have every section to write drafted and reviewed at the same time, each by its own writer and reviewer: … Expected outcome: Every section to write has its accepted text in the shared data, sections/<id>.md, with the reviewer's remaining notes in sections/<id>.notes.md.
> - Process SectionWriting — Give the report one accepted section: … This is an independent process over one section. …
>   - variable `subject` = "Drip irrigation" — The report's subject.
>   - variable `audience` = "new allotment holders" — The audience the report is written for.
>   - variable `heading` = "How it works" …, variable `bullets` = ["The main parts","A day of use"] …

The fz7/s5 point (a flat chart, and a child with no subject) is fixed. The deep grouping lost a point of its own.

## Expert answers (5)

All five are honoured.
- `data:change-comments`: each named section gets its comment as `comment`.
- `states:bound:ProposeOutline` and `states:bound:AssembleReport`: `rounds.max` 3, fresh on each assembly.
- `states:condition:GiveBrief`: at least one question.
- `states:condition:ReviewSection`: the reviewer checks the requester's change too, as ReviewSection's description says.

## Path checks

The paths are distinct and pinned: visits, children, files and forms.
- `bound-propose-outline` and `outline-never-formed` are the same route: three malformed ProposeOutline visits, then `checkFailed`. One is redundant.
- `bound-propose-outline` holds 3 answers and plays 1.
- `real-approved` carries a spare `approveOutline` and a spare `approveReport` answer.

## Findings

See `evaluation.json`.
