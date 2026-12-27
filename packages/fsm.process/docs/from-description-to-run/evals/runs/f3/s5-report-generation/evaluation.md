# Evaluation: s5-report-generation, f3 (Formalize3)

**Total 23 / 24. C9: pass.**

Everything was rerun on fresh copies with a frozen copy of the skill's scripts. The library was compiled from `model.json`; no session followed the skill, so there are no `FRICTION:` lines to quote. Recompiling the model gives the same `processes/` and `paths/`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: Report, Section`, exit 0. `check.sh` on both copies: `validate: ok; build: ok`. The two mapping lint lines are scored under C5. |
| C2 | 3 | 22 of 22 scripted paths pass on both copies, and every expected path is covered (table below). |
| C3 | 3 | Every stage, decision, person, loop and parallel group of the source is in the chart. The retries and the end `unfinished` go beyond the source, but follow the owner's answers and are marked `(assumed)` in `MAPPING.md`. |
| C4 | 3 | People are `asks`, sections are spawned children, files made from data are writes, agents have `Write` where they produce files. See Hierarchy and Agent states. |
| C5 | 2 | `EndUnfinished` has one text for its outcome and its event, "The writer or the reviewer could not finish the section after its retries." `check.sh` reports that it joins two facts and has the wrong subject. It is also false where it is used: only `checkFailed` leads there, without any retry. |
| C6 | 3 | CEL tables only, no hand-written handlers. Spawn keys are fixed per visit (`"section-" + item.id + "-v" + state.visit`). Loops without a person are bounded: `fixRounds` 2, `rounds` 3, `maxRetries` 2. `cases: ok (14 table leaves, 6785 cases, 11 from cases.json)`. The weak agent checks (finding 1) are outside this criterion's wording. |
| C7 | 3 | For all 22 paths the two copies have identical traces (ids and times masked), instance counts and `.md` file contents. |
| C8 | 3 | `LOG.md`: 2 compiles, 1 check run, 268 s of machine time, $1.276, 2 agent calls, 1 question round, no dead end. |
| C9 | pass | `real-approved` ended `approved` in 41 s with six real agent calls. |

## Expected paths

| expectation | path | result |
| --- | --- | --- |
| happy path | `approved` | `approved`, 2 children |
| outline sent back once | `approve-outline-sent-back` | `approved`; goes back twice, so the first round is included |
| a section needing two fix rounds | `section-review-fixes-needed-twice` | `approved`; Draft and Review visited 3 times |
| two rounds spent, accepted with notes | `section-review-accepted-as-is` | `approved`; the notes are in the appendix |
| final changes to one section | `approve-report-changes-asked` | `approved`; jobs `section-s1-v1`, `section-s2-v1`, `-v2`, `-v3` |
| cancel | `approve-outline-abandoned`, `approve-report-abandoned` | `abandoned` |

## Expectations

| expectation | met | where |
| --- | --- | --- |
| Brief: subject, audience, at most 8 questions | yes | `Brief`; more than `maxQuestions` (8) asks again |
| Outline: agent and approval loop, reason passed back | yes | `sentBack` carries `reason` and sets `comments`, which `ProposeOutline` reads |
| One child per section, in parallel, two fix rounds, notes kept | yes | `WriteSections`, `Section/Writing`, `Publish` writes `sections/<id>.md` and `.notes.md` |
| Assemble in outline order, introduction, conclusion, appendix | yes | `JoinSections`, `Frame`, `Assemble` |
| Changes re-spawn only the named sections, with new keys | yes | `skipIf` with `redo`; key ends in `-v<visit>` |
| Ends approved, abandoned | yes | plus `unfinished`, from the owner's answer |

## C4: hierarchy

| composite | purpose | outputs |
| --- | --- | --- |
| `Report/Outline` | propose and revise until approved | `title`, `sections`, and also `redo` and `changes`, which `ApproveOutline` only resets for the later stage |
| `Report/Assembly` | build the report | `report.md` |
| `Section/Writing` | draft and review one section | `section.md`, `remainingNotes` |

Each is a real phase with a description, an outcome and outputs its leaves write. The final approval is a single step at the root, which is enough.

Context reaches the agents from their ancestors. From the C9 run's `agent.Draft.1.json` (`root.1`), with the value of `sections` cut:

> ## Where this state sits
>
> - Part of the process Report — Take a request for a technical report through an approved outline and reviewed sections to an approved report. Expected outcome: report.md holds the report the requester approved; else the report is abandoned, or unfinished when a section could not be written.
> - Started by its state Report › WriteSections — Write every section at the same time; on a return from the final approval, only the sections named there. […]
>   - variable `sections` = […]
>   - variable `redo` = [] — The ids of the sections that go through writing again; empty the first time.
> - Process Section — Write one section of the report and have it reviewed until it is accepted. […]
> - Inside Section › Writing — Draft the section and have it reviewed, revising until it is accepted or two rounds of fixes are spent. Expected outcome: section.md holds the accepted section; remainingNotes holds the notes that remain.

The prompt then lists the inputs twice: with their values under "Inputs", and again by name under "What to read".

## C4: agent states

| state | tier | effort | fit |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | fits: writing |
| `Report/Frame` | normal | medium | fits: writing |
| `Section/Draft` | normal | medium | fits: writing |
| `Section/Review` | normal | low | acceptable; it judges prose against rules, so `medium` would fit better |

No state names a vendor's model.

## C9: real agents

- **`real-approved`** ended `approved`. `report.md` has the title, introduction, both sections, and a conclusion. Each section covers its three bullets and explains terms for newcomers. Both reviewers accepted at once, so the notes are empty and there is no appendix.
- **My own path** sent the outline back, then asked for "a short worked example of a consumer that crashes before it acknowledges" in s2. It also ended `approved`, in 73 s. Only s2 was written again (`section-s2-v2`): the new text adds the example, and the diff shows no other change in the section. `Frame` ran a second time.
- No real reviewer asked for fixes in either run, so the fix loop was tried only with stand-ins.

## Path checks

The paths pin routes, visits, child counts, headings and variables, and `check.sh` prints no `AMBIGUOUS` line. They are weak on what changes between rounds. I tested this on copies:

| change made to a copy | path | result |
| --- | --- | --- |
| the spawn passes `""` for `changes` and `current` | `approve-report-changes-asked` | still passes |
| `Frame` writes nothing on visits 2 and 3 | `approve-report-changes-asked` | still passes |
| `Draft` writes nothing on visits 2 and 3 | `section-review-fixes-needed-twice` | still passes; the published section says "Round 1" |

- `check.sh` reports one of these gaps itself: `NEEDED Section: var reviewNotes (Review → Draft): no path checks it where it is used`.
- `approve-outline-abandoned` and `-2` have identical checks and differ only in the answer (cancel or decline). The same holds for `approve-report-abandoned` and `-2`.
- In `section-review-accepted-as-is` and `section-review-fixes-needed-twice` both sections go through the fix rounds, though `MAPPING.md` says "one Section".
- Not taken by any path: `WriteSections:childFailed`, `Frame:failed`, `Frame:checkFailed`, `Review:checkFailed`.

## What the model could not express

- The model declares no departures, and the library lacks nothing the source asks for.
- One limit is not declared: the model cannot say that a revisited agent must have changed its file. The compiler knows it (`NOT_FIXABLE` in `findings.ts`), but `RESULT.md` does not say so.
- The final approval takes one text of changes for all the named sections. The writer is told to apply those "that concern this section". The source does not ask for more.

## Findings

1. **High, skill: a revision that changes nothing passes.** `Draft` and `Frame` check only that their files exist and are not empty, which the previous visit's files satisfy. The compiler finds this (`stale-evidence`) but only as a note. Fix: in `compiler/chart.ts`, require on a revisit that the file changed, or clear it first; then drop the rule from `NOT_FIXABLE` in `compiler/findings.ts`.
2. **High, skill: no path pins the data of a redo.** The requester's changes, the current text and the reviewer's notes can all be lost with every path green. Fix: in `compiler/artifacts.ts` and `compiler/children.ts`, make a revisit's stand-in rows depend on that data and write it into the file; in the skill's `scripts/paths-needed.mjs`, count a spawn parameter as covered only when a check depends on it.
3. **Medium, skill: the added `EndUnfinished` state says something false.** Fix: in `compiler/model.ts:705-721`, describe what the decision read; in `compiler/findings.ts`, turn the mapping lint's lines into findings.
4. **Medium, skill: "one Section" paths drive both sections when the step is `Review`.** Fix: `itemKey` in `compiler/children.ts:112-121`.
5. **Low, skill: the generated real-agent path has no loop.** Fix: `compiler/compile.ts:304-342`.
6. **Low, skill: an answered owner question is still listed as open** in `RESULT.md`. Fix: `compiler/findings.ts`.
7. **Low, skill: prompts list every input twice.** Fix: `promptOf` in `compiler/artifacts.ts`.

## Top three changes to the compiler, schema or guide

Only the first would have raised this score (C5). The other two fix defects the rubric's wording does not catch.

1. `formalize3/compiler/model.ts`: a true, single-fact description for the `End…` states it adds.
2. `formalize3/compiler/chart.ts`, with `findings.ts`: a revisited agent step must have changed the files it claims.
3. `formalize3/compiler/artifacts.ts` and `children.ts`: stand-ins and checks that depend on the changes, the current text and the notes, for the one item concerned.
