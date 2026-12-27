# Evaluation: s5-report-generation, run f1 (Formalize3)

Total **22 / 24**. C9 **pass**. Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The compiled library, not the compiler's current state, is what is scored; the compiler had newer uncommitted edits at evaluation time.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate` and `validate --strict`: `valid: Report, Section`, no warning; `check.sh`: `validate: ok; build: ok`. |
| C2 Every path runs | 3 | 15 of 15 scripted paths `PASS` on both copies. Every expected path is there: `approved`; `approve-outline-outline-sent-back`; `section-review-fixes-needed-twice` and `section-review-accepted-as-is`; `match-sections-sections-named`; `approve-outline-abandoned` and `approve-report-abandoned`. How weak their content checks are is scored under C4. |
| C3 Fidelity | 3 | Brief (default limit 8, `Report/process.json`), outline loop, one parallel `Section` per outline section, two fix rounds then `acceptedAsIs` with notes, join, introduction and conclusion, appendix, and approval with redo of the named sections only. Children on the redo path: 2 + 1 + 1 = 4. `CountQuestions` and `MatchSections` enforce limits the source states; the send-back for each is listed as an assumption. A declined brief ends `abandoned`, which the rubric allows. |
| C4 Right primitives | 2 | Primitives, hierarchy, context and tiers are right (below). One point lost for two faults: a form reopened by a decision does not say why, and the path checks cannot see wrong section content. |
| C5 Goals and events | 2 | Imperative descriptions, one fact per event, phase outcomes produced by their children. But two decision outcomes always hold: `Report/process.fsm.json:298` "known to be within maxQuestions or above it", `:1355` "Every line … is known to name a section, or one is known not to". `GUIDE.md` forbids exactly this. |
| C6 Code | 3 | CEL tables only. Spawn key `"section-" + item.id + "-v" + state.visit`; `skipIf` at `:823`. `fixRounds` is bounded at 2, agent rounds at 3. The other loops pass through a person. |
| C7 Reproducible | 3 | For all 15 paths: same end, same instance count, and identical hashes of every `.md` file between the two copies. |
| C8 Effort | 3 | 2 `Compile`, 1 `Check`, 1 question round, no dead end. 229 s machine time, $1.042, 2 agent calls. The writer's own `kit/check.mjs` runs are not in `metrics.json`, so they are not counted. |

## C9: real agent

`check.sh <copy> claude real-approved` gave `PASS real-approved (approved)`. ProposeOutline, two Draft, two Review and WriteFrame all ran with the `claude` adapter.

- `report.md` has the title, introduction, both sections in outline order and a conclusion. Each section answers its question at length for the stated audience. The introduction and conclusion say only what the sections support.
- Both reviewers accepted the first draft, so both notes files are empty and there is no appendix, as intended.
- **Not exercised by a real agent:** the Draft/Review fix loop, an outline revision and a section redo. `real-approved` contains none of them.

## C4 in detail

**Hierarchy.** `Outline` (propose, approve, revise) and `Assemble` (join, frame, compose) are real phases. Each has a description, an outcome and declared outputs that its leaves write. `Section` is a child process per item, and its result returns through shared `sections/<id>.md` and `notes/<id>.md`. `Section` also lists the role `requester`, which does nothing there.

**Agent states.** All four fit writing and judging against rules. No `agent.model` is set.

| state | tier | effort |
| --- | --- | --- |
| `Report/ProposeOutline` | normal | medium |
| `Report/WriteFrame` | normal | medium |
| `Section/Draft` | normal | medium |
| `Section/Review` | normal | medium |

**Context.** From `.home/section-review-accepted-as-is/…/root.1/jobs/agent.Draft.1.json` (the `sections` value is shortened):

> ## Where this state sits
> - Part of the process Report — Take a request for a technical report through an approved outline and reviewed sections to an approved report. Expected outcome: report.md holds the report the requester approved; else the requester abandoned it.
> - Started by its state Report › WriteSections — Have every section written and reviewed at the same time; after a change request, only the sections it names. Expected outcome: The shared data holds each section's accepted text, sections/<id>.md, and its remaining reviewer notes, notes/<id>.md.
>   - variable `sections` = [{"id":"s1", …}, {"id":"s2", …}] — The outline's sections in order …
>   - variable `changeRequest` = null — The changes asked, one per line …
> - Process Section — Write one section of the report and have it reviewed until it is accepted. …

The context comes from the ancestors. On a redo, `changes` and `previousText` arrive in the child; on a fix round, the notes arrive as `reviewNotes` and as "How the previous visit ended".

**Fault 1: a reopened form does not say why.** `MatchSections` sends the reason "Start every line with the id of a section of the report (s1, s2), then a colon and what to change." The run log holds it, but forms `ApproveReport/2` and `/3` print the same text as `/1` (`logs/check/match-sections-section-unknown.txt`). `GiveBrief/2` after `tooManyQuestions` is the same. For a table leaf, `src/core/instance.ts:2038-2051` adds the reason only on the engine's own re-ask, and neither message reads `state.reason`. A requester who names no section gets the same form back in silence.

**Fault 2: the path checks are weak on content.** `AMBIGUOUS` printed nothing, and routes, visits and child counts do tell the paths apart. But all sections share one stand-in text, so `report.md` holds the same paragraph under both headings. Three deliberately broken libraries were run through `check.sh`:

| break | result |
| --- | --- |
| `JoinSections` puts section s1's text under every heading | 15 of 15 `PASS` |
| `WriteSections` passes no change request and no previous text to a redo | 15 of 15 `PASS` |
| `Draft` no longer reads `reviewNotes` | 15 of 15 `PASS`, plus a `D2` validator warning |

The first two would ship a wrong report with every check green. The check's own `NEEDED Section: var reviewNotes (Review → Draft): no path checks it where it is used` points at the third.

## Expectations

| expectation | met |
| --- | --- |
| Brief form, at most 8 questions | yes; questions are one text field, one per line, counted by `CountQuestions` |
| Outline agent and approval loop, reason passed back | yes |
| Parallel section children, Draft/Review bounded to two fix rounds, notes kept | yes |
| Assemble in outline order, introduction and conclusion, appendix | yes |
| Final approval: approve, named sections only with new keys, cancel | yes |
| Ends approved and abandoned | yes, plus the engine's `failed`, `checkFailed`, `childFailed` |

## What the model could not express

RESULT.md declares no departures, and I found nothing the source asks for that the library lacks. Small limits:

- The changes to named sections are free text, `s1: what to change`, one line each. A form has only flat fields, so there is no picker of sections, and a change written over several lines is refused.
- A section that fails stops the whole run (`failed` or `childFailed`). The source is silent; this was asked and is recorded as an assumption.

## Findings

There is no skill session here and no `FRICTION:` line. Under this format's three targets, compiler and guide findings are filed as `skill`, with the Formalize3 file named.

1. **skill, high.** Generated paths cannot see swapped, stale or unrevised section content. *Fix:* `formalize3/compiler/artifacts.ts`: `marked()` (line 175) adds the "Round n of <item>" line only to text starting with `# `. This model's check forbids a heading, so nothing was marked. Mark untitled text too, by appending the line, and mark path rows by item and visit; then make `files` checks expect each item's own line under its own heading.
2. **skill, high.** A form reopened by a decision does not show the reason. *Fix:* `formalize3/compiler/chart.ts`: when a branch, answer or outcome with a `reason` leads to a form, add `state.reason` to that form's message on later visits. `completeness.ts` (`reopen-why`, about line 680) must stop accepting a `reason` alone as shown. `GUIDE.md` says "a form the branch reopens shows it", which is untrue today.
3. **skill, medium.** No path checks what a redo or a fix round receives (`changes`, `previousText`, `reviewNotes`). *Fix:* `formalize3/compiler/artifacts.ts` and `children.ts`: make the redo and fix rows match on those inputs (`when`), so a missing input leaves no row and the path fails.
4. **skill, low.** Two decision outcomes hold whatever happens. *Fix:* `formalize3/compiler/completeness.ts` (about line 389) catches only some wordings; also catch "within X or above it" and "known to …, or … known not to".
5. **skill, low.** The real-agent path takes no loop, so C9 proves only the straight route. *Fix:* `formalize3/compiler/compile.ts` (about line 285): add a second real path with one outline send-back and one named section change.
6. **engine, low.** A send-back `reason` into a table form is dropped without a message. *Fix:* `src/core/instance.ts:2038`: show it as for a trigger leaf, or have the validator warn when the form does not read `state.reason`.

**Already changed upstream?** I recompiled `model.json` in scratch with the compiler as it stood during this evaluation (uncommitted edits on top of a5035f32). It makes 19 paths, all passing. All three breaks still pass all of them, and no form message reads `state.reason`, so findings 1 to 3 still stand.
