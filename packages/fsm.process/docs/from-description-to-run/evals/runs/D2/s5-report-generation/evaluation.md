# Evaluation: D2, s5-report-generation (alternative D, the compiler)

Rerun on fresh copies with a frozen copy of the skill's scripts: two full scripted checks (`a`, `b`), two real-agent paths, five probe paths of mine and three deliberate breakages (mutations). Nothing in the work folder but this file and `evaluation.json` was written.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Report, Section`, no error or warning; `validate: ok; build: ok` on both copies. |
| C2 | 3 | 11 of 11 scripted paths pass on both copies, and all five expected paths are there (table below). The coverage is full; what the paths check is weak (finding 1). |
| C3 | 3 | Every stage, person, loop, bound and end of the source is in the chart. `ListMissing` and `Attempts` come from the owner's answer `section-not-written`; the abandon at the brief is recorded as an assumption. |
| C4 | 2 | The primitives, tools, tiers and result passing are right. Two gaps: a request naming an unknown section reopens the approval form with no explanation, and the write, list-missing, retry region is flat in the root although its steps share cells. |
| C5 | 3 | Imperative descriptions, checkable outcomes, one fact per event. Nit: `Section`'s outcome speaks only of the accepted section, while its end `notAccepted` leaves none. |
| C6 | 3 | No hand-written code; the rules layer passes (`cases: ok`, 15 table leaves, 7149 cases). Spawn keys are fixed per visit (`section-<id>-v<visit>`); `fixRounds` stops at 2, `attempts` at `missingAttempts`, and malformed agent answers at 3 calls. |
| C7 | 3 | All 11 trace files are byte-identical between `a` and `b`; all 93 run data and shared files have the same paths and contents. |
| C8 | 3 | 2 validate attempts (`compile.ts --check`), 5 check runs, no dead end. Wall 243 s, expert wait 11 s, machine time 232 s, $1.73. |
| **Total** | **23 / 24** | |
| C9 | pass | `real-approved` ended `approved` in 36 s. My extra path through both person loops also ended `approved`. |

## C2: expected paths

| expected | path | result |
| --- | --- | --- |
| happy path | `approved` | pass |
| outline sent back | `approve-outline-outline-sent-back` (twice) | pass |
| two fix rounds, then accepted with notes | `section-fix-rounds` | pass; the report does hold the appendix, but the path does not check it |
| final changes to one section | `named-sections-sections-known` (twice) | pass; 4 children: 2, then 1, then 1 |
| cancel | `abandoned`, `approve-outline-abandoned`, `approve-report-abandoned` | pass |

Also passing: `check-failed`, `failed`, `outline-revised`, `frame-revised`.

## Expectations

| expectation | verdict |
| --- | --- |
| Brief: subject, audience, up to 8 questions | met: eight flat fields, blanks filtered out |
| Outline by an agent, approval loop, comments passed back | met: `outlineComments` and the event's reason |
| One child per section in parallel, two fix rounds, then accepted with notes | met: `acceptedAsIs` sets `remainingNotes`; `Publish` writes them to `notes/<id>.md` |
| Joined in outline order, introduction and conclusion, appendix | met: `Join`, `Frame` (agent), `Compose` |
| Only named sections redone, with new spawn keys | met: `section-cost-v1`, `-v2`, `-v3`, and only `section-risks-v1` |
| Ends approved and abandoned | met; `checkFailed`, `failed` and `childFailed` are the engine's |

## C4: hierarchy, context, tiers

- `Report/Assembly` (Join, Frame, Compose) is a real phase: description, outcome, and output `report.md`, written by `Compose`. `Section` is a real per-item process. It declares no `outputs` at its root; its results are declared as shared exports in `process.json`.
- `Sections`, `ListMissing` and `Attempts` form one phase ("get every section accepted") and share `missing.md`, `attempts` and `redoSections`, but sit flat in a root of nine children.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Report/Outline` | normal | medium | fits (writing) |
| `Report/Assembly/Frame` | normal | medium | fits (writing) |
| `Section/Draft` | normal | medium | fits (writing) |
| `Section/Review` | normal | medium | fits (judging against rules) |

No state uses a vendor's `agent.model`.

"Where this state sits", from `section-fix-rounds`, `root.1/jobs/agent.Draft.2.json` (values shortened with …):

> - Part of the process Report — Take a requester's brief through an approved outline and sections written at the same time to an approved technical report. Expected outcome: report.md holds the report the requester approved; else the report is abandoned.
> - Started by its state Report › Sections — Write every section at the same time; on a later visit, only those the requester named or that are missing. Expected outcome: Every accepted section's text is in the shared data, sections/<id>.md, with its remaining notes in notes/<id>.md.
>   - variable `sections` = [{"id":"cost", …}, {"id":"risks", …}] — The outline's sections in order …
>   - variable `redoSections` = [] — The ids of the sections to write again …
>   - `report.md` (the parent's file, not in your folder) — The report: title, introduction, sections in outline order …
> - Process Section — Write one section of the report, reviewed and revised until it is accepted. Expected outcome: …

The context comes from the ancestors, and the reviewer's notes arrive both as `reviewNotes` and under "How the previous visit ended". The prompts repeat each input's description under "What to read", which the engine's "Inputs" already gives.

## C9: real agent

- `real-approved`: outline, two parallel sections, two reviews, frame, all by the `claude` adapter. The files match the outcomes: two sections in outline order, an introduction and a conclusion, no appendix (no notes left).
- `real-loops` (mine): the outline was sent back asking for the ids `cost` and `risks` with the risks first, then the report was sent back asking for the cost section in at most 80 words. The outline followed. Only the cost section was rewritten (3 children) and it came back as one short paragraph with no table. `Frame` ran again.
- Every real review accepted at once, so the draft and review loop has not been exercised by a real agent.

## The path checks

`check.sh` prints no `AMBIGUOUS` line, because route, visits and children tell the paths apart. The `files`, `forms` and `vars` checks add little: every path reaching the report checks the same six `report.md` headings, and each round of a form checks only the title.

I broke the library three ways and ran the full check on each. **All 11 paths passed every time:**

| breakage | what is lost | result |
| --- | --- | --- |
| `Publish` writes empty notes | the reviewer's remaining notes and the appendix | 11 PASS |
| `skipIf` inverted | a change request rewrites the sections that were *not* named | 11 PASS |
| the spawn passes an empty `changeRequest` | the writer never learns what to change | 11 PASS |

Cause: the compiler's simulation runs with an empty `shared` (`compiler/simulate.ts:84`), skips shared writes, and keeps only the first six headings of a file (line 130). It never sees the section texts, the notes or the appendix. The checker warned about part of this: `NEEDED` lines for `remainingNotes`, `reviewNotes`, `section.md` and the parameter `id`.

## Probes of routes no generated path takes

| probe | result |
| --- | --- |
| every section fails | works: 3 rounds, 6 children, gaps marked in the body and the appendix, `approved` |
| one section fails once | works: only that section is written again (3 children) |
| an unknown section is named | works, but the second form is identical to the first: nothing says the name was unknown |
| the section's heading is typed instead of its id | treated as unknown, with the same silent form |
| blank comment, blank changes | both forms are asked again |

So the retry branch, which carries the owner's answer, is correct, but the session's evidence does not show it. RESULT.md does list these routes as `unproved`.

## What the model could not express

`departures` is empty and RESULT.md says "None". No source requirement is missing from the library, but three limits should have been recorded or are open:

1. **A list in a form.** Fields are flat, so "up to eight questions" became `question1` to `question8`, and "named sections" became one text of comma-separated ids. The requester cannot pick from the outline or give each section its own change.
2. **A reason on a decision.** A form answer and an agent outcome can carry `reason`; a branch cannot (`model.schema.json`, `$defs.branch`). A cell set by the branch and shown in the form's message would have worked, but the guide does not say so.
3. **A child that fails, in the generated paths.** `compiler/routes.ts:84` excludes the `missing` route, so no path can take it.

## Findings

Target `skill` means the compiler here, since no skill session made this folder. There are no `FRICTION:` lines to quote.

1. **High, skill: the generated paths miss real breakage.** See the three mutations. Fix in `compiler/simulate.ts`: play the children's shared writes into `shared` before the parent reads them, give each item's stand-in text a distinct value, and check that text, the notes and the last headings in the `files` checks. Pin which item each respawned child is.
2. **High, skill: the branch made from the owner's answer has no path.** `Sections:sectionMissing`, `ListMissing` and both `Attempts` events are `unproved`. Fix in `compiler/routes.ts` and `compiler/artifacts.ts`: allow `missing`, with children whose agent row fails, once recovering and once until the attempts are spent.
3. **Medium, skill: a decision's send-back is silent.** `NamedSections` sends `sectionUnknown` to `ApproveReport`, whose form reopens unchanged. Fix: `reason` on `$defs.branch` in `model.schema.json`, emitted by `compiler/chart.ts` and shown by the form; and in `writer/GUIDE.md`, say that a decision returning to a form must tell the person why.
4. **Medium, skill: a realizable path is dropped, and RESULT.md still lists it.** `named-sections-section-unknown` is dropped as "not realizable by the generated data", yet answering `pricing` takes that route. `formAnswers` (`compiler/artifacts.ts:142`) loses track of a cell set by anything but a plain field, here a `split`. Fix: let the answer carry an `example`, or try the decision's example in the form's text field. In `compiler/compile.ts:167`, list only the paths kept.
5. **Low, skill: sections must be named by id.** Fix in `writer/GUIDE.md`: match what a person types against both the id and the heading.
6. **Low, skill: the retry region is not a phase.** Fix in `writer/GUIDE.md`: a loop whose steps share cells is a phase.

## Top three changes to the compiler, its schema or the guide

1. `compiler/simulate.ts`: simulate shared data and check content, not only headings (finding 1). This would not change C2 as the rubric counts it, but it is the largest gap in the evidence.
2. `model.schema.json` with `compiler/chart.ts` and `writer/GUIDE.md`: a `reason` on decision branches (finding 3). This is the change most directly tied to the point lost in C4.
3. `compiler/routes.ts` with `compiler/artifacts.ts`: paths for a child that is not accepted, and for decisions fed by a computed answer (findings 2 and 4).
