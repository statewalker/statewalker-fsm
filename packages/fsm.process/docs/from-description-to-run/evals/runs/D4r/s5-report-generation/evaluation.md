# Evaluation: D4r, s5-report-generation (alternative D, the compiler)

**Total: 23 / 24. C9: pass, with a caveat:** the skill's own `check.sh … claude` stopped every real run early because of a checker bug (below). The library passed once that one word was corrected in a scripts copy.

Rerun on fresh copies with a frozen copy of the skill's scripts. Mutations and probes ran on further copies; nothing in the library was changed.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Report, Section`, no warnings; `validate: ok; build: ok` on both copies. |
| C2 | 3 | 13 of 13 scripted paths PASS on both copies. Expected paths: happy (`approved`), outline sent back (`outline-approval-outline-sent-back`), two fix rounds (`section-fix-rounds`), changes to one section (`named-sections-sections-named`), cancel (`outline-approval-abandoned`, `final-approval-abandoned`). What the paths check is weak: see "Path checks". |
| C3 | 3 | Every source step is in the chart, and `MAPPING.md` agrees with it. The two-round bound is exact (`Section/process.fsm.json:279-291`), notes go to an appendix, and only named sections are redone (`Report/process.fsm.json:785`). Cancelling at the brief goes to the source's own `abandoned` end and is recorded as an assumption. No invention found. |
| C4 | 3 | People are `asks`, sections are spawned children, the join is code, results return through shared data, and each agent has only the tools it needs. Hierarchy and tiers below. Gap: a reopened form does not say why (finding 2). |
| C5 | 2 | Events name one fact and descriptions are imperatives. Two outcomes state routes, not checkable facts: `QuestionCount` ("goes to the outline; any other goes back", `Report/process.fsm.json:366`) and half of `NamedSections` (`:1315`). |
| C6 | 3 | CEL tables only. Spawn keys are fixed per visit (`section-<id>-v<visit>`, `:772`). Loops without a person are bounded. The fix counter is set once per event. Probe: one malformed draft in each of three rounds still ended `approved`, so the retry counter resets between rounds. |
| C7 | 3 | Same end, child count and `.md` file hashes on both copies for all 13 paths. |
| C8 | 3 | 2 validate attempts (`compile.ts --check`), 3 check runs, no dead end; 219 s machine time, $1.60. One real finding on the way (an incomplete decision example), fixed in one edit. |

## Expectations

| Expectation | Met |
| --- | --- |
| Brief form, at most 8 questions | yes: `maxQuestions` defaults to 8, `QuestionCount` enforces it |
| Outline agent and approval loop, comments passed back | yes: `outlineComments` |
| One child per section in parallel; Draft ↔ Review, two fix rounds, then accepted with notes | yes: `acceptedAsIs` |
| Results and notes returned to the parent | yes: `sections/<id>.md`, `notes/<id>.md` in shared data |
| Assembly in outline order, intro, conclusion, appendix | yes: `JoinSections`, `Frame`, `Assemble` |
| Final approval: approve, change named sections with new spawn keys, cancel | yes: real run spawned `section-cache-failure-v2` only |
| Ends approved and abandoned | yes, plus the engine's failure ends |

## Hierarchy, tiers and context (C4)

`Report` is flat except for `Assembly`, a real phase: a description, an outcome, three cells of its own, and the declared output `report.md`, which its leaf `Assemble` writes. `Section` is a child process with one purpose. The writer removed two phases (`Outlining`, `Writing`) because the compiler was dissolving them.

| Agent state | Tier | Effort | Fits |
| --- | --- | --- | --- |
| `Report/Outline` | normal | medium | yes (planning a short outline against rules) |
| `Report/Assembly/Frame` | normal | medium | yes (writing) |
| `Section/Draft` | normal | medium | yes (writing) |
| `Section/Review` | normal | medium | yes (judging against bullets) |

None names a vendor's model. "Where this state sits", from the real redo's `agent.Draft.1.json` (`root.3`), abridged at the `…`:

> - Part of the process Report — Write a technical report on the requester's subject, from its brief to the requester's approval. Expected outcome: report.md holds the approved report; else the report is abandoned.
> - Started by its state Report › Sections — Write every section at the same time; after a change request, only the named ones. Expected outcome: Every section's accepted text is in the shared data, sections/<id>.md, and its remaining notes in notes/<id>.md.
>   - variable `sections` = […]
>   - variable `redo` = ["cache-failure"] — The ids of the sections to write again; empty when every section is to be written.
> - Process Section — Write one section of the report and have it reviewed, until it is accepted. …

The context comes from ancestors and inputs, not hand-written text.

## Path checks

`check.sh` printed no `AMBIGUOUS` line, and routes and visits tell the paths apart. The data checks tell little: every path that assembles a report checks the same `report.md` headings. I broke the chart on copies to see what the 13 paths notice:

| Mutation | Result |
| --- | --- |
| The reviewer's remaining notes are dropped | 13 of 13 PASS |
| The appendix is removed from `report.md` | 13 of 13 PASS |
| Every section's text is published empty | 13 of 13 PASS |
| A redo gets neither the requester's changes nor the current report | 13 of 13 PASS |
| `skipIf` removed (`named-sections-sections-named` only) | FAIL, as it should (`children Section: 6, expected 4`) |

The first four also passed with the route and rule layers on. `check.sh` prints four `NEEDED` lines on these crossings, and the driver still ends `check: ok`.

- `checkFailed`, the end the owner's answer settled, has no path: the generated one was dropped. With three malformed rows for the first child, that same path passes, so the chart is right and the stand-ins are wrong.
- 12 of 39 transitions are taken by no path.
- `real-approved` checks only its end.
- The stand-in introduction starts with `# Introduction` though its cell says "without a heading", and `paths/approved.json:43` pins that wrong heading.

## C9

| Run | Scripts | Result |
| --- | --- | --- |
| `real-approved`, twice | frozen | NOT ENDED: "waits on nothing: root.2 Section/Draft; root.1 Section/Draft" |
| evaluator's change path | frozen | NOT ENDED, same line |
| `real-approved` | one word added | PASS (approved) |
| change path, a name not in the real outline | one word added | PASS; took a real reviewer fix round |
| change path, `cache-failure` | one word added | PASS; redid only that section |

The writers were still working when `check.sh` quit. The engine marks a job `started` until it has a handle (`src/core/job-records.ts:49`, `src/core/jobs.ts:405`), but `trace.mjs:282` counts only `pending`, `blocked` and `running` as alive, so six quiet seconds end the run. The added word is `"started"`.

The agents' files meet the outcomes: sections without headings, covering their bullets, an introduction and a conclusion, no appendix when no notes remain. In the redo, the new section differs from the old by the one requested sentence.

## What the model could not express

- **Departures: none declared**, and nothing the source asks for is missing from the library.
- **Why a form came back.** The model gives a `reason` for `tooManyQuestions` and `sectionUnknown`, and it is in the log, but the second `brief` and `finalApproval` have the same message as the first.
- **Phases by stage.** Outline and approval cannot stay a phase: the compiler keeps only phases whose steps share cells of their own.
- **What a path should prove.** The model has no place to say "the appendix must show the notes", so the compiler cannot check it.

## Top three changes to the compiler

1. **Check the data, not only the route.** `alternatives/D-compiler/compiler/artifacts.ts` and `simulate.ts`: carry the children's shared writes through the simulation, and pin a child's section text in `body.md`, the last review notes and the appendix heading in `report.md`, and the redo's parameters where the child uses them.
2. **Tell the person why a form reopened.** `alternatives/D-compiler/compiler/chart.ts`: show the sending decision's `reason` in the message of the form it reopens.
3. **Make failure paths real.** `compiler/artifacts.ts` (the `missing` case, line 321): give the first child malformed rows up to its `rounds`. `alternatives/D-compiler/check.sh`: report a dropped path as a finding when no other path reaches its end.

For the score itself, C5 is the only point lost: `writer/GUIDE.md` should say that a decision's outcome is the fact it settles, not where each branch goes.

## Findings

There are no `FRICTION:` lines, as this was not a skill session. The full list with fixes is in `evaluation.json`.
