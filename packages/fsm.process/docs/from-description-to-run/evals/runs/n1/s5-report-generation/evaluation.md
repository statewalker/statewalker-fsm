# Evaluation: s5-report-generation, n1 (Formalize3)

**Total 22 / 24. C9: pass.** All checks were rerun on fresh copies with a frozen copy of the scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate --strict`: `valid: Report, Section`, exit 0. `build --home <tmp>`: exit 0, two bundles. `check.sh` prints one wording remark (counted in C5). |
| C2 | 3 | 33 of 33 scripted paths pass on both fresh copies. Expected paths: happy `approved`; outline sent back `approve-outline-sent-back` (twice); two fix rounds `section-review-accepted-as-is` and `section-review-fixes-needed-twice`; change to one section `name-sections-sections-named-sets-2`; cancel `approve-outline-abandoned`, `judge-abandoned`. |
| C3 | 2 | Every stage, person, loop and end of the source is in the chart. Point lost: a redo can drop a remaining note from the appendix (finding 1). Additions are owned: changing only the introduction or conclusion is the expert's answer i5, `workStopped` is marked `(engine)`. The final approval is two forms (`Judge`, `NameSections`) where the source has one decision. |
| C4 | 3 | Four `asks`; one `Section` child per section with key `section-<n>-v<visit>`, `skipIf` sparing the unnamed ones; results return through `shared/sections` and `shared/notes`; joining and composing are code. `Draft` and `Revise` have `Write`. Composites and tiers below. |
| C5 | 2 | Descriptions are imperatives and outcomes can be checked. Faults: `Revise.kept` joins two facts (flagged by `check.sh`); `Tell`'s criterion is 'proven by' an event that does not exist; the goals of the code states repeat their outcomes. |
| C6 | 3 | CEL tables only, no imported code beyond the generated stand-ins. The fix loop is bounded (`fixRounds` < 2), agent retries by `rounds: 3`. Spawn keys are fixed per visit. `fixRounds` is raised in the event's `set`, not in a handler. |
| C7 | 3 | For all 33 paths, copies a and b have the same end, the same instance count and the same hash over all `.md` files (for example `name-sections-sections-named`: 5 instances, 10 files, `5b1a5e27` on both). |
| C8 | 3 | LOG.md: 3 `Compile` (validate attempts), 3 `Check`, no dead end, 549 s machine time, $3.662, 10 agent calls, 1 question round. `logs/tries` counts 9 draft checks by the writer inside its own turns; they are not `Compile` states and are not counted. |

## C9, real agent

- `real-approved` with `claude`: `PASS (approved)`. Outline, two drafts, two reviews and the introduction were all written by the real agent; report.md has the title, introduction, both sections in order and a conclusion. No fix round occurred.
- Added by the evaluator, `real-change-section` (change section 2, then approve): `PASS (approved)`, three children. Section 1 kept its text (same hash); section 2 was revised from its own text and now gives a yearly cost per person, as asked. The introduction was revised too.
- `Revise` was not run by a real agent in either run: the reviewer accepted every first draft.

## C4, hierarchy and tiers

`Outline`, `Assemble`, `FinalApproval` and `Section/DraftAndReview` are real phases, each with a description, an outcome and declared outputs that its leaves write.

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `ProposeOutline` | normal | medium | yes: a plan within fixed rules |
| `Introduce` | normal | medium | yes |
| `Draft` | normal | medium | yes |
| `Review` | normal | medium | yes: judging against rules |
| `Revise` | normal | medium | yes |

No `agent.model` is set. From the prompt of `Revise` (`section-review-accepted-as-is`, `root.1/jobs/agent.Revise.1.json`):

> - Part of the process Report — Take a subject, an audience and questions through an approved outline and reviewed sections to a technical report the requester approves. […]
> - Started by its state Report › Sections — Write every section at the same time, or only those the requester named. […]
> - Process Section — Write one section of the report: draft it, have it reviewed and revise it until it is accepted. […]
> - Inside Section › DraftAndReview — Draft the section and have it reviewed, revising until accepted or two rounds of fixes are spent. […]

The context comes from the ancestors. The hand-generated 'What to read' list below it repeats the inputs (finding 6).

## The path checks

Each fault was put into a copy of the chart, then the full `check.sh` was run:

| fault | noticed |
| --- | --- |
| the redo respawns the sections that were not named | yes, 5 paths fail |
| the requester's comments are not passed to the sections | yes, 6 paths fail |
| the title is passed as the section's question | yes, 27 paths fail |
| the comment is no longer prefilled in `NameSections` | **no, 33 pass** |

The stand-ins check what each agent is given, so most paths are strong. No `AMBIGUOUS` line appears, yet two paths have identical checks (findings 3 and 4). Not proven by any path: `Sections:childFailed`, the three `checkFailed` routes inside `Section`, and `sentRevise` (a `revised` answer with unchanged text).

## What the model could not express

- No departures are recorded in `model.json`.
- Form fields are flat (string, number, integer, boolean), so the requester cannot give one comment per named section. One text goes to all of them and each writer picks out its part by number.
- A `choice` form carries only a comment, so naming the sections became a second form. A `questions` form with an `enum` field could have kept it to one.
- `childFailed` has a route but no generated path can reach it.
- Lacking against the source: old reviewer notes are not carried into a redo (finding 1).

## Top three changes to the compiler, schema or guide

1. `formalize3/writer/GUIDE.md` (and `compiler/review.ts`): a redo passes on every shared result it overwrites, and medium open review findings go back to the writer. Would have raised C3.
2. `formalize3/compiler/model.ts` with `compiler/acceptance.ts`: rename events in acceptance references too, and report an unresolved one. C5.
3. `formalize3/compiler/completeness.ts`: catch 'and' joining two facts, as `scripts/mapping.mjs` does. C5.

## Findings

1. **skill, medium**: Section/Review: a section accepted as is with an open note, then named for an unrelated change, can lose that note. A redo gets currentText but not the old notes, the Review brief says a departure 'that currentText already had, is no fault', and Publish overwrites notes/<number>.md. The gap stays in the text and leaves the appendix. The session's own review found it (RESULT.md, Open) and shipped it. Read from the prompt and chart, not reproduced in a run.
   Fix: formalize3/writer/GUIDE.md, spawn paragraph: a redo hands the child every shared result the redo overwrites (text and notes), and the reviewer keeps the notes that are still true. Also send a medium `open` review finding to the writer when a fix round remains (formalize3/compiler/review.ts).
2. **skill, medium**: MAPPING.md and the chart say Report/Tell's criterion is proven by 'Tell sends no told'. The compiler renames the event told to workStopped (logs/data.txt), but the acceptance still looks up Tell.told. RESULT.md still reports 'Acceptance criteria nothing proves: None'.
   Fix: formalize3/compiler/model.ts normalizeEvents (line 1143): rewrite acceptance `by` references together with the event. formalize3/compiler/acceptance.ts:50: report how 'unknown' as a finding to fix.
3. **skill, medium**: Two paths make identical checks: judge-sections-to-change-sets and judge-sections-to-change-sets-2 differ only in their answers. What sets them apart, the comment prefilled in NameSections, is not checked: with the form's `defaults` deleted on a copy, all 33 paths still pass and check.sh exits 0. approve-outline-outline-approved-sets likewise shows only framingComments in its final vars, since Judge resets sectionComments; there the stand-in's input check does cover the value.
   Fix: formalize3/compiler/simulate.ts, form checks (about lines 309-340): also pin the evaluated `defaults` of each opened form, and drop or report a '-sets' path whose checks equal another's.
4. **engine, low**: check.sh prints no AMBIGUOUS line for those two paths: trace.mjs skips pairs whose traces have the same description ('the same way with other data').
   Fix: scripts/trace.mjs, `ambiguous`: report pairs whose path files are equal apart from `answers`.
5. **skill, low**: check.sh flags Revise.kept, 'The writer left the section as it is and said why.', as joining two facts. The line was in the driver's own check output (RESULT.md, Checks) and never became a finding: the compiler's TWO_FACTS tests only 'or'.
   Fix: formalize3/compiler/completeness.ts:50: use the regular expression of scripts/mapping.mjs, or have compiler/findings.ts turn that check.sh line into a finding.
6. **skill, low**: The generated prompts repeat every input under 'What to read' and say to fetch it 'through read_data', although the engine has already printed each value under 'Inputs' in the same prompt.
   Fix: formalize3/compiler/artifacts.ts promptOf (line 57): list only files and inputs that may be absent, and drop the rest.
7. **skill, low**: A comment written beside a cancel at the final approval is stored in framingComments ('What the requester wants changed in the introduction or the conclusion'), which nothing reads after the end. The guide's rule that every non-decline answer sets a cell from the comment leads to this.
   Fix: formalize3/writer/GUIDE.md, form paragraph: a comment beside a cancel goes to a cell of its own, given out with the end, or is not kept.
8. **skill, low**: The generated real-agent path (real-approved) takes no loop and no section change, so Revise and the redo are never tried with a real agent. The evaluator's added path through a section change passed.
   Fix: formalize3/compiler/routes.ts or artifacts.ts: add a second real path through the first send-back of a person.

There are no `FRICTION:` lines to quote: this folder has no log written by a session.
