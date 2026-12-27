# Evaluation: s5-report-generation, f2 (Formalize3)

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. **Total: 23 / 24. C9: pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh`: `validate: ok; build: ok` on both copies, no warning. The run's own strict check (`logs/validate-strict.txt`) prints `valid: Report, Section`. |
| C2 | 3 | 19 of 19 scripted paths PASS on both copies, and every expected path is covered (table below). `AskRetry:retryAsked` and `WriteSections:childFailed` are taken by no path. |
| C3 | 3 | All five stages, both approvals, the parallel writers, the two-round bound, the appendix and both ends are in the chart. `AskRetry` and the decline at the brief are not in the source, but come from the expert's answers (`logs/expert/r1-answers.txt`). One `MAPPING.md` claim is false: see "Unknown section name". |
| C4 | 2 | Right primitives, real phases, fitting tiers. Three behaviour faults, each reproduced: a requester who misnames a section is not told; one writer's failure stops the others and reports them as failed; `Frame` passes with its old text after a change. |
| C5 | 3 | Descriptions are imperatives; events carry one fact each; the phases' outcomes are produced by their steps. Weak: `MAPPING.md` "Goals" lists only the two processes, not the phases `Outline`, `Write` and `Assemble`. |
| C6 | 3 | CEL tables only; the TypeScript is the fixed stand-in player with local imports. Spawn keys are fixed per visit (`section-s2-v2`). Agent calls stop at 3 malformed answers, fixes at 2 rounds. |
| C7 | 3 | Same end, instance count and content of the shared data and Markdown files for all 19 paths in both copies, after normalising run ids. |
| C8 | 3 | 2 `Compile` (validate attempts), 1 `Check`, no dead end. 217 s machine time without the expert, $0.90, 2 agent calls, 1 question round with 2 answers. The writer's own `check-model` runs inside the `Model` call are not counted in the logs. |
| C9 | pass | `check.sh <copy> claude real-approved`: `PASS real-approved (approved)`. All four agent states ran on `claude`. |

## Expectations

| Expectation | Result |
| --- | --- |
| Brief: form, at most 8 questions | met; the limit is the parameter `maxQuestions`, checked by `CountQuestions` |
| Outline: agent and approval loop, comments passed back | met; I also ran five send-backs, and the three-call limit does not end the loop |
| One parallel child per section, Draft and Review, two fix rounds, notes kept | met; in the C9 run the two drafts started 4 ms apart |
| Assemble: joined in order, introduction, conclusion, appendix | met |
| Final approval: only the named sections again, new spawn keys | met; two change rounds spawn 4 children in all, and children 3 and 4 are both "When queues hurt" |
| Ends: approved, abandoned | met; `failed` and `checkFailed` are the engine's |
| Path: happy | `approved` |
| Path: outline sent back | `approve-outline-sent-back` (twice) |
| Path: two fix rounds | `section-review-accepted-as-is`, `section-review-fixes-needed-twice` |
| Path: change to one section | `match-sections-sections-found` |
| Path: cancel | `approve-outline-abandoned`, `approve-report-abandoned` |

## C4 in detail

**Unknown section name.** `MatchSections` sends `sectionUnknown` with the reason "No section has the heading given: Pricing. ...", but the message of `approveReport` (`Report/process.fsm.json:1578`) does not show `state.reason`. In `match-sections-section-unknown`, the three `approveReport` messages are identical. `MAPPING.md:82` says the requester is "told which name was not found". The cause is `toldWhy` in `compiler/chart.ts`: it drops the reason when *any* cell the reason names is already in the message. The reason names `namedSections` and `sections`; the message shows only `sections`. `Brief` does get its reason ("Give at most 8 questions, one per line.").

**One failure stops the other writers.** I made the first section's writer fail once while the second was still at work (own path, on a copy):

- route: `WriteSections -childFailed-> AskRetry -retryAsked-> WriteSections`, 4 children;
- `root.2: Section > Write > Draft`: stopped in the middle of its draft;
- the form says "could not be written or reviewed: - Absorbing traffic spikes - When queues hurt", though the second never failed.

The expert's answer was "Trying again reruns only the failed section". When a writer runs out of malformed answers instead (`checkFailed`), the join waits for everyone, the form names only the failed section, and a retry spawns only that one. Both runs then end `approved`.

**Old introduction accepted.** With a `Frame` stand-in that returns `framed` on later visits without writing anything, the change path still ends `approved`, and `introduction.md` still holds the first round's text. `MAPPING.md` says both texts are written again. The compiler's completeness check reports this (`stale-evidence`, for `Frame` and `Draft`), but `findings.ts:46` turns it into a note, so the writer never saw it. For `Draft`, the review that follows limits the damage.

**Hierarchy.** `Outline`, `Assemble` and `Section/Write` each have one purpose, a description, an outcome and declared outputs their steps write.

**Context.** It comes from the ancestors. From the C9 run, `agent.Review.1.json`, "Where this state sits":

> - Part of the process Report — Take a requester's brief through an approved outline and reviewed sections to a technical report the requester approves. [...]
> - Started by its state Report › WriteSections — Have every section written and reviewed at the same time; [...]
>   - variable `sections` = [{"id":"s1","question":"How does a queue absorb a traffic spike?","heading":"Buffering the Burst", ...}]
> - Process Section — Write one section of the report and have it reviewed until it is accepted. [...]
> - Inside Section › Write — Draft the section and have it reviewed, revising until it is accepted or two rounds of fixes are spent. [...]

**Tiers.** Every agent state has both values, and none names a vendor's model.

| State | Tier, effort | Fit |
| --- | --- | --- |
| `Report/ProposeOutline` | normal, medium | right |
| `Report/Frame` | normal, medium | right |
| `Section/Draft` | normal, medium | right |
| `Section/Review` | normal, medium | right |

## C9: what the agents wrote

The outline has one section per question, three bullets each, questions copied word for word. Both sections make their bullet points for readers new to queues, and the reviewers accepted both at the first pass, so the notes are empty and there is no appendix. The introduction and conclusion say only what the sections support. The run did not exercise a real fix round or a requested change.

## The path checks

No path is reported `AMBIGUOUS`: routes, visits and child counts tell them apart. The content checks are weaker:

- **`forms` are vacuous.** Every form is checked for the same two strings, the subject and the title. This hid the unknown-name fault, and `count-questions-too-many-questions` does not check the reason shown on the second brief.
- **The change is not pinned.** `match-sections-sections-found` checks the same section text as `approved`; nothing checks that the writer received "Add an example of a retry storm.", nor which section was written again. It did, by the job files.
- **Reviewer notes.** `check.sh` says it: `NEEDED Section: var reviewNotes (Review → Draft): no path checks it where it is used`.
- **The retry has no path.** Four retry paths were dropped as "not realizable": stand-in rows match on the visit number inside a child, so a section's second child fails like its first.

## What the model could not express

`model.json` declares no departure, and nothing the source asks is missing from the library. Two limits show in behaviour:

- a spawn cannot say "wait for the other children when one fails";
- an outcome cannot say "this file was written on this visit".

The requested change is one text for all named sections; the source does not ask for one per section.

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill | high | A requester who misnames a section gets the same form back, with no reason | `compiler/chart.ts`, `toldWhy`: drop the reason only when the message shows *every* cell it names |
| skill | high | A writer that fails stops the writers still at work, and the form lists them as failed | `compiler/chart.ts`: when the spawn has `missing`, end a failed child on an end of its own, so the join waits for all children |
| skill | medium | `Frame` passes on a later visit without writing anything | `compiler/findings.ts:46`: send `stale-evidence` to the writer, and let an outcome in `model.schema.json` require a file written on this visit |
| skill | medium | Generated `forms` checks look only for the subject and the title | `compiler/simulate.ts:270-285`: check the reason shown, and the strings that differ from the form's previous opening |
| skill | medium | No path takes `retryAsked` or `childFailed` | `compiler/children.ts`: let a stand-in row match the spawn's visit, so a second try can succeed |

There are no `FRICTION:` lines to quote: the writer's log holds one remark, about a path that did not reach "too many questions", which it fixed itself.

## Top three changes to the compiler

1. `compiler/chart.ts`, `toldWhy`: require every cell named in the reason to be shown before dropping it.
2. `compiler/chart.ts`: keep the other children running when one fails, by ending the failed child on an end that `missing` sees.
3. `compiler/findings.ts` and `model.schema.json`: make stale evidence a finding the writer must fix, with a way to require a fresh file.
