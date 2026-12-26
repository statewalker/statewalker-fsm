# Evaluation: fz8 / s5-report-generation (Formalize export, style tables, grouping phases)

Rerun with the frozen snapshot `frozen-fz8`: `FSM_CLI=<frozen-fz8>/packages/fsm.process/scripts/cli.mjs` and a copy of its `check.sh`. Two fresh copies `a` and `b` of the work folder are in `fzi/fz8/s5-report-generation/eval/s5-report-generation/`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a` and `check.sh b` print `validate: ok; build: ok`. `logs/check/validate.txt` shows `valid:` with no warning. The mapping lint printed nothing. |
| C2 | 3 | Both copies: 10/10 scripted paths `PASS`: approved, bound-propose-outline (checkFailed), decline-approve-outline, decline-give-brief, invalid-then-cancel (abandoned), kept-as-is, outline-repeat, report-repeat, sendback-propose-outline (approved), section-failed (childFailed). No `AMBIGUOUS` line. Expectations covered: happy end (approved, real-straight); outline sent back once (`approved`: `ApproveOutline:sentBack`, `ProposeOutline` ×2); a section with two fix rounds (`kept-as-is`: `root.1/ReviewSection:toFix` ×2 then `keptAsIs`, `DraftSection` 3 visits, `shared/sections/costs.json` checked); final changes to one section (`approved`: `ApproveReport:changesAsked`, `WriteSections` 2 visits, `children {"SectionWriting": 3}` = 2+1); cancel at the outline (decline-approve-outline) and at the report (invalid-then-cancel). |
| C3 | 3 | MAPPING.md maps all five stages, each with a quote. The brief form checks `maxQuestions` (8) and at least one question. The outline is an agent state plus an approval loop, with comments kept in `outlineComments`. Sections are one `SectionWriting` child each, with a Draft↔Review loop bounded by `maxFixRounds` (2) and `keptAsIs` setting `notes`. `PublishSection` writes the section to shared data, and `CollectSections` gathers them in outline order. Step 4 is an agent writing the introduction and conclusion, then a code assembly with the appendix. Final approval asks for changes to named sections (`sectionsToWrite`) and re-spawns only those, keyed `"section-" + item.id + "-v" + string(state.visit)`. A cancel at the brief goes to `abandoned` (allowed). Nothing is invented. |
| C4 | 3 | Primitives: three `asks`; CEL rules for every decision; `spawn.forEach` over `vars.sectionsToWrite` with a join (`children.all(...)`); results reach the parent through shared `sections/<id>.json`; four agent states with prompts, stand-ins and `Write`. **Hierarchy (fixed since fz7):** the root has three phases (`Outlining` ⊃ GiveBrief + `AgreeOutline` (ProposeOutline, ApproveOutline); `Drafting` = WriteSections + CollectSections; `Finalising` ⊃ `Assemble` (WriteIntroductionAndConclusion, AssembleReport) + ApproveReport). Each composite has a description, an outcome and declared outputs (`Outlining`: brief, outline, sectionsToWrite; `Drafting`: acceptedSections; `Finalising`: sectionsToWrite, report.md; `Assemble`: report.md). Depth 3; every composite has 2 children, the root 3; SectionWriting is 3 flat leaves. **Child context (fixed since fz7):** the spawn passes `subject`, `audience`, `heading`, `bullets`, `comment`, `previous`, and the section writer sees them with their values. Tiers: ProposeOutline, WriteIntroductionAndConclusion, DraftSection and ReviewSection are all `normal`/`medium` (writing, or judging against rules: a fit). None sets `agent.model`. |
| C5 | 3 | Descriptions are imperatives ("Propose the outline from the brief; …"). Outcomes are checkable ("report.md holds the title, the introduction, every section in outline order and the conclusion; when reviewer notes remain, an appendix lists them"). Each event names one fact. MAPPING.md Goals names, for every composite, the children that produce its outcome. |
| C6 | 3 | `logs/code-size.json`: `codeLines` 0 (triggers 0, handlers 0), 19 CEL rules, 1 spawn, 3 writes. Spawn keys are fixed per visit. The loops with no person in them are bounded (`rounds.max` 3, `maxFixRounds`). |
| C7 | 3 | `a` and `b`: the same `PASS` lines. Routes and visits of all 10 paths are identical (md5 of the `route:`/`visits:` lines is the same). All 52 final data and shared files are identical by hash. |
| C8 | 3 | `logs/metrics.json`: 22 agent calls and `reworkCalls` 3. One WritePhase was revised (root.8: `ReviewSection.accepted: to "PublishSection" is neither …`). Verify sent the build back once (`toPaths`: `FAIL bound-propose-outline`), so it took 2 rounds. There was no dead end. Machine time is 925 s wall less 25 s expert wait = 900 s (15.0 min), costing $4.79. That is slower and dearer than fz7/s5 (9.8 min, $2.74) and the skill i17 (≈11.5 min). The extra time is Detail's four WritePhase calls (611 s; the biggest took 238 s). |
| C9 | pass | `check.sh a claude real-outline-sent-back` printed `PASS real-outline-sent-back (approved)` in 46 s. It made 7 real calls (ProposeOutline ×2, DraftSection ×2, ReviewSection ×2, WriteIntroductionAndConclusion), all on claude-sonnet-5-6 at normal/medium. The revised outline follows the comment "Make each bullet point concrete enough for a homeowner to act on": report.md's costs section gives a quote checklist and a worked running-cost example. report.md has the title, an Introduction, two sections and a Conclusion. Both reviewers accepted at once, so real agents did not exercise the fix loop. |

**Total: 24 / 24. C9: pass.**

## Where this state sits (DraftSection, scripted path `approved`)

> - Part of the process TechnicalReport — Write a technical report on a requester's subject: agree an outline, write and review every section at once, assemble the report and get the requester's approval. …
> - Started by its state TechnicalReport › Drafting › WriteSections — Write every section listed in sectionsToWrite at the same time, one process SectionWriting each; …
> - Process SectionWriting — Draft one section of the report, … Expected outcome: The section is accepted, its text published with the reviewer's remaining notes.
>   - variable `subject` = "Heat pumps in old houses" — The report's subject.
>   - variable `audience` = "homeowners" — The report's audience.
>   - variable `heading` = "Costs" …, variable `bullets` = ["The purchase price","The running costs","Which grants apply"] …

fz7/s5's lost point was a flat root and a section writer with no subject. Both are fixed here.

## Expert answers (5)

All five are honoured.
- `data:change-request-content` (section names plus a comment each): ApproveReport's `changes` lines are `<id>: <comment>`, and each child gets `comment`.
- `states:condition:ReviewSection` (the reviewer checks once more, and what is still listed becomes the notes): `keptAsIs` fires only on the third review with fixes (`kept-as-is`: ReviewSection 3 visits).
- `states:bound:ProposeOutline`: 3 tries (`rounds.max` 3).
- `gap:conflict:I21+I24`: the two-round rule wins.
- `gap:conflict:I14+I36`: the outline loop is unbounded and ends on approval or cancel.

## Path checks

The paths pin what makes them distinct: visits, children and files. But:

- No scripted plain happy path. `approved` bundles an outline send-back, a fix round and a change request; the straight path exists only as `real-straight`.
- Spare answers. `bound-propose-outline` holds 5 answers and plays 1. `real-outline-sent-back` holds 3 `approveOutline` and 2 `approveReport` answers, one spare of each.

## Findings

See `evaluation.json`.
