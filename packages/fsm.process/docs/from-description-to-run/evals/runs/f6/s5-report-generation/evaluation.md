# Evaluation: s5-report-generation, run f6 (Formalize3)

Total **23 / 24**; C9 **pass**. Everything below was rerun by the evaluator on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: Report, Section`, no warning; `check.sh`: `validate: ok; build: ok` on both copies. |
| C2 | 3 | 17 of 17 scripted paths PASS on both copies (exit 0). All five expected paths are covered (table below). The score follows the rubric's share of paths; one check is blind, see finding 1. |
| C3 | 3 | Every stage, person, loop and the parallel group is in the chart, and nothing the source does not need was added. Extra ends (`unwritten`, the engine's `failed`, `checkFailed`, `childFailed`) are failures; `unwritten` was asked of the expert. |
| C4 | 3 | Forms for the requester, spawned children, agent prompts with stand-ins, code for joining. See "Primitives and hierarchy". |
| C5 | 2 | `Section/EndCouldNotWork`'s outcome is "A step before is known to have had no result.", not a result of that state, and its only rule is `when: true`. `Report`'s outcome names approved and abandoned but not `unwritten`. The rest are imperatives and checkable facts. |
| C6 | 3 | CEL tables only, no trigger or handler code. Spawn key `section-<slug>-v<visit>`; writes replace whole files; `fixRounds` bounds the review loop at 2 and `rounds.max` 3 bounds each refused answer. |
| C7 | 3 | All 17 `*.trace.json` files are byte-identical between the two copies (end, steps, visits, children, files, vars, forms). `report.md` hashes match on the three paths compared. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, 1 question round, no dead end; 156 s machine time, $0.804. The writer also repaired 12 findings inside its one `Model` call. |
| C9 | pass | `real-approved` with `claude`: `ended (approved)`. An extra path with loops also passed. |

## Expectations

| Expected | Found | Path |
| --- | --- | --- |
| Brief form, at most 8 questions | `Brief`, `maxQuestions` default 8. Evaluator's probe: 9 questions were asked again, then accepted when corrected | `approve-outline-outline-sent-back-asked-again` (blank subject) |
| Outline agent and approval loop, comments passed back | `ProposeOutline` / `ApproveOutline`; `outlineComments` and the reason reach the agent | `approve-outline-outline-sent-back` |
| One child per section in parallel, two fix rounds, notes kept | `Sections` spawns `Section`; `Review` sends `acceptedAsIs` at `fixRounds >= 2` | `section-review-accepted-as-is`, `section-review-fixes-needed-twice` |
| Assembly in outline order, introduction and conclusion, appendix | `JoinSections`, `Frame`, `Compose` | all `approved` paths; appendix in `section-review-accepted-as-is` ("Review notes 3") |
| Only named sections re-spawned, with new keys | `skipIf`; children: 4 after two rounds of changes to one of two sections | `final-approval-changes-asked` |
| Ends approved and abandoned, at outline and final approval | yes, and at the brief (asked of the expert) | `approved`, `approve-outline-abandoned`, `final-approval-abandoned` |

## Primitives and hierarchy (C4)

- `Outline` (propose, revise, approve) and `Assemble` (join, frame, compose) are real phases. Each has a description, an outcome and declared outputs its leaves write: `title` and `sections`, and `report.md`.
- `Outline` also declares `redo` and `changes`, only to empty them before the first `Sections` visit. That is plumbing, not part of an outline.
- `Section` returns its text through shared data, declared in `process.json` `exports`.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | fits: writing against rules |
| `Report/Frame` | normal | medium | fits: writing |
| `Section/Draft` | normal | medium | fits: writing |
| `Section/Review` | normal | medium | fits: judging against rules |

No state has a vendor's `agent.model`.

"Where this state sits", from `final-approval-changes-asked`, `instances/root.3/jobs/agent.Draft.1.json` (values shortened):

> - Part of the process Report — Take a request for a technical report through an approved outline and reviewed sections to an approved report. Expected outcome: report.md holds the report the requester approved; else the report is abandoned.
> - Started by its state Report › Sections — Have every section written at the same time; after a request for changes, only the named ones. Expected outcome: Every section's accepted text is in the shared data, sections/&lt;heading&gt;.md, with its remaining notes in notes/&lt;heading&gt;.md.
>   - variable `sections` = […] — The outline's sections, in order […]
>   - variable `redo` = ["why-event-tables"] — The slugs of the headings of the sections to write again.
> - Process Section — Write one section of the report: draft it, have it reviewed and revise it until accepted. […]

The context comes from the ancestors, not from hand-written text. The prompts do list each input twice: the engine's "Inputs" and the compiler's "What to read".

## The path checks

- Strong: routes, visits and child counts tell the paths apart (no `AMBIGUOUS` line), and `$given` in `standins.gen.json` checks what each agent is given, including `changes`, `previous`, `reviewNotes` and the reason.
- **Blind to replaced text.** The evaluator changed `Section/Publish` in a copy so it never replaces a section's earlier text. All 17 paths still passed. The re-spawned child's stand-in writes the same text as the first child ("Round 1 of Why event tables…"), so `report.md` cannot show whether the change arrived.
- The outline loop has the same weakness: the stand-in returns the same outline after comments.
- The `forms` checks say nothing: each one looks only for the title "Event tables over triggers". Six approved paths also share identical `vars`.
- Not run by any path (`unproved`): `Frame` `failed` and `checkFailed`, `Review` `failed` and `checkFailed`, `Sections` `childFailed`.

## C9

- `real-approved`: approved; six agent calls, all by `claude`. `report.md` has the title, introduction, both sections in outline order and a conclusion, with no appendix because no notes remained.
- Evaluator's path (on a copy): outline rejected with "Use exactly these two headings, in order: Benefits, then Costs.", then a change to "Costs" only. Approved. The headings became Benefits and Costs; only `section-costs-v2` was spawned; the new text added the requested review-time part and left the rest as it was.
- Both real runs had every section accepted at its first review, so no real agent went through the review-and-fix loop.

## Findings

1. **high, skill (compiler)**: a re-spawned child's stand-in text equals the first one, so no path proves that a changed section reaches the report (mutation above). Fix: in `formalize3/compiler/artifacts.ts` `defaultRow`, put a short form of the parameters that differ on a re-spawn (here `changes`) in the sampled text, and have the path's `files` check expect it. `changes` is left out today: only the first three short text or list parameters the step reads are used.
2. **medium, skill (compiler)**: the model routes `childFailed` to `unwritten` (`model.json:512`), but the chart sends it to the end `childFailed`. `settleChildren` in `formalize3/compiler/model.ts` deletes the route and reports nothing, and RESULT.md's answer `sectionFailed` still says it goes to `unwritten`. A failing `Publish` in a copy ended the run `childFailed`, with the other section stopped. A writer or reviewer that cannot work does reach `unwritten`. Fix: keep the route through a deciding state (`endAfter`), or report the change as a finding.
3. **medium, skill (writer's guide)**: one text of changes goes to every named section, so with two sections each writer is asked for the other's changes, and each reviewer must check "that the changes asked were made". The model records it as an assumption; it was not asked of the expert. Fix: in `formalize3/writer/GUIDE.md` (form and spawn), say that an answer about several items is taken per item, or that the brief tells the agent to act only on what concerns its item.
4. **low, skill (compiler)**: `EndCouldNotWork`'s outcome does not state its own result. The working tree's uncommitted `model.ts` already rewords it; recompile to confirm.
5. **low, skill (compiler)**: `forms` checks look only for the title. Fix: in the generated path checks (`compiler/artifacts.ts`), check text that differs by round or path, such as a revised heading.
6. **low, skill (compiler)**: `paths/real-approved.json` has no loop, so C9 as shipped never tries a send-back. Fix: in `compiler/compile.ts`, generate a second real path that rejects the outline once.

There are no `FRICTION:` lines: the folder comes from the compiler, not from a session of the skill.

## What the model could not express

- RESULT.md lists no departures, and nothing the source asks is missing from the library.
- The one thing the model says that the library does not do is `childFailed` → `unwritten` (finding 2).
- Changes given separately for each named section are possible in the model but were not modelled (finding 3).

## Top three changes

1. `formalize3/compiler/artifacts.ts`: make a re-spawned child's stand-in text, and a revised outline, differ from the first, and check it in the report.
2. `formalize3/compiler/model.ts`: never drop a route the writer gave without a finding; give generated end states a real outcome. The outcome wording is the only point lost (C5), together with the root outcome that leaves out `unwritten`.
3. `formalize3/writer/GUIDE.md`: ask that the root's outcome cover every end the model adds, and that answers about several items be split per item.
