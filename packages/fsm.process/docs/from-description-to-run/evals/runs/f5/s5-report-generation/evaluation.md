# Evaluation: s5-report-generation, f5 (Formalize3)

**Total 23 / 24. C9: pass.** Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: Report, Section`, no warnings. `cli build` gives both hashes. |
| C2 | 3 | 20 of 20 scripted paths pass, and all five expected paths are among them (table below). Some checks are weak: see "The path checks". |
| C3 | 3 | Every stage, decision, person, loop and end of the source is in the chart. The additions (retries, `sectionFailed`) come from the owner's answer and are marked `(assumed)` in `MAPPING.md`. |
| C4 | 3 | Forms for the requester, one child per section, agents with stand-ins and the tools they need, code for joining. Results come back as shared files. Details below. |
| C5 | 2 | Most goals and events are good. `EndSectionFailed` describes a route and has no real outcome; the Report outcome leaves out the ends `checkFailed`, `failed` and `childFailed`. |
| C6 | 3 | Rules are CEL tables, with no trigger code. The spawn key is fixed per visit (`Report/process.fsm.json:843`). Loops without a person are bounded: 3 calls, 2 fix rounds, 2 retries. The only imports are the stand-in player and its JSON. |
| C7 | 3 | Two runs on fresh homes: same end, instance count, file list and `.md` contents for all 20 paths. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, 2 agent calls, 1 question round, 250 s of machine time, $1.224, no dead end. |
| C9 | pass | `check.sh c claude real-approved`: `PASS real-approved (approved)`. |

## Expectations

| expected | result |
| --- | --- |
| Brief: subject, audience, at most 8 questions | Met. My probe with 9 questions gets the form again, with the reason. |
| Outline: agent and approval loop, reason passed back | Met. My probe with 5 send-backs still ends `approved`. |
| Sections: parallel children, two fix rounds, then accepted with notes | Met. Notes are kept in `shared/notes/<id>.md`. |
| Assemble: code join, agent introduction and conclusion, appendix | Met. The appendix is left out when no notes remain (declared assumption). |
| Final approval: approve, change named sections, cancel; new spawn keys | Met: keys such as `section-s2-v2`. An unknown section id gets the form again. |
| Ends: approved, abandoned (at both places) | Met. |
| Path: happy | `approved` |
| Path: outline sent back | `approve-outline-sent-back` (twice) |
| Path: section needing two fix rounds | `section-review-fixes-needed-twice`, `section-review-accepted-as-is` |
| Path: final changes to one section | `final-approval-changes-asked` |
| Path: cancel | `abandoned`, `final-approval-abandoned` |

## C4: hierarchy, context, tiers

- `Outline` (propose and approve), `Assembly` (join, frame, assemble) and `Section/Writing` (draft and review) are real phases. Each has a description, an outcome and outputs its leaves write. One wart: `Outline` also declares `redoSections` and `changeRequest`, only to initialise them.
- Agents get their context from their ancestors. From `agent.Draft.1.json` of the scripted path `final-approval-changes-asked`:

> ## Where this state sits
>
> - Part of the process Report — Take a requester's brief through an approved outline and reviewed sections to an approved technical report. […]
> - Started by its state Report › Sections — Have every section written and reviewed at the same time; after a change request, only the named ones. […]
>   - variable `sections` = [{"id":"s1","question":"What does a cache save us?", […]
>   - variable `redoSections` = [] — The ids of the sections the requester wants changed; empty on the first round, when every section is written.
> - Process Section — Write one section of the report and have it reviewed until it is accepted. […]
> - Inside Section › Writing — Draft the section and have it reviewed, revising until accepted or two rounds of fixes are spent. […]

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | yes: writing |
| `Report/WriteFrame` | normal | medium | yes: writing |
| `Section/Draft` | normal | medium | yes: writing |
| `Section/Review` | normal | medium | yes: judging against rules |

No state names a vendor's model.

## The path checks

There are no `AMBIGUOUS` lines, and routes, visits and child counts tell the paths apart. What passes between states is not proved. I broke the charts on copies and reran the paths concerned:

| change | paths rerun | result |
| --- | --- | --- |
| `skipIf` inverted: the request for s2 redoes s1 (`section-s1-v2`, `section-s1-v3`) | both `final-approval-changes-asked*` | still PASS |
| `changeRequest` and `previousText` passed as "" | both `final-approval-changes-asked*` | still PASS |
| review notes not given to `Draft` | `section-review-accepted-as-is`, `section-review-fixes-needed-twice` | still PASS (one new validate warning, D2) |

The delivered chart itself is right here. In my probe asking for changes to both sections, each redone `Draft` got the change text and its own previous text. The run also reports 4 state and event pairs no path takes: `Sections:childFailed`, `WriteFrame:failed`, `WriteFrame:checkFailed`, `Review:checkFailed`.

## C9: the real run

It ended `approved` as expected, with 6 Claude calls. `report.md` has the title, introduction, two sections in outline order and a conclusion. Both sections answer their question for new backend developers and start without a heading. There is no appendix, correctly, since both notes files are empty. Both reviews accepted the first draft, so **no agent loop was tried with real agents**: the fix rounds and the redo are proved with stand-ins only.

## What the model could not express

- The model declares no departures, and nothing the source asks for is missing.
- One limit is not declared: form fields are flat, so the requester gives one text of changes for all named sections, and each writer picks out its part.

## Findings

1. **skill, high.** The redo paths prove neither which section is redone nor that it gets the change. On copies I (a) inverted skipIf in Report/Sections, so the paths' `s2` request redid s1 twice (spawn keys section-s1-v2, section-s1-v3, no section-s2-v2), and (b) passed "" for changeRequest and previousText. Both final-approval-changes-asked paths still pass in both cases. They only count 4 children, and every redraft has the same stand-in text. paths-needed calls changeRequest and redoSections covered because `vars` pins them in the parent.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts and simulate.ts: pin what each child's agent is given on each path (item, changeRequest, previousText, reason). The uncommitted `$given` work in artifacts.ts, children.ts, simulate.ts, compile.ts and the skill's scripts/standins.ts does this; I did not run it. Finish it, recompile s5 and repeat both mutations.
2. **skill, medium.** The review notes' way back to the writer is untested. With the fixesNeeded reason replaced by "x" and reviewNotes removed from Draft's inputs, section-review-accepted-as-is and section-review-fixes-needed-twice still pass. The run itself says so: `NEEDED      Section: var reviewNotes (Review → Draft): no path checks it where it is used`. It is filed as a note, so nobody acts on it.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/findings.ts: file NEEDED as a `compiler` finding, not a `note`, when the compiler generates the paths; the `$given` comparison should then clear it.
3. **skill, medium.** RESULT.md contradicts itself. Its Findings still list as open "when one Section child fails, what happens to the others and to Report? Today the whole run fails", while its Questions table shows the owner's answer applied: Section retries, then ends sectionFailed, and Sections waits for every child (the section-*-failed-elsewhere paths prove it). questionsOf drops answered findings; findingsOf does not.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/findings.ts: in findingsOf, turn an owner finding whose id is in model.answers into a note; packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts (child-failure): do not say "the whole run fails" when the child routes its agents' failures to an end the spawn's `missing` handles.
4. **skill, low.** Goal wording. The compiler adds EndSectionFailed (Section/process.fsm.json:465) with the description "End the run as sectionFailed." and the outcome "A step before is known to have had no result.": a route, not a goal. The Report outcome names approved, abandoned and sectionFailed, but the run can also end checkFailed, failed or childFailed.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/model.ts:760: take the description and outcome from the end's own description ("Record that the section has no accepted text."); packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md (ends): the process outcome also covers the engine's ends left unrouted.
5. **skill, low.** The final approval takes one free text of changes for all named sections, and every redone writer gets all of it. Draft's prompt tells it to pick its own part by "its id or heading", but id is not among Draft's or Review's inputs; it can only be worked out from the parent's `sections` list in "Where this state sits". Form fields are flat, so one change per section cannot be asked, and RESULT.md declares no departure.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json: allow a form field that is a list of {item, text}, and pass each child its own text; until then packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: a child given a text shared by all items also reads its item's id.
6. **skill, low.** final-approval-changes-asked sends the same request (s2, same text) twice. No generated path redoes two sections at once or a different section in the second round. My own probes of both pass (4 and 6 children).
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts and artifacts.ts: in the second round of a redo loop, name another item than in the first.
7. **skill, low.** The Outline phase declares redoSections and changeRequest as outputs, because ApproveOutline sets them to [] and "" for a loop that only starts at FinalApproval.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json and compiler/chart.ts: let a cell have an initial value, so no unrelated step has to set it.

The skill's `FRICTION:` lines do not exist for this session (`LOG.md` is written by the driver). The nearest is the writer's own note: "The retry route compiles, but no path reaches it."

## Top three changes to the compiler, schema or guide

1. `packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts` and `simulate.ts`: pin what each agent is given on each path (finding 1; uncommitted work on this exists).
2. `packages/fsm.process/docs/from-description-to-run/formalize3/compiler/model.ts:760` and `writer/GUIDE.md`: goal wording for generated end steps, and outcomes that cover the engine's ends (finding 4). This is the only one that costs a point here.
3. `packages/fsm.process/docs/from-description-to-run/formalize3/compiler/findings.ts`: close answered owner findings, and act on `NEEDED` (findings 2 and 3).
