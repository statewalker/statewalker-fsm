# Evaluation: s5-report-generation, run D3 (alternative D, the compiler)

Total **23 / 24**. C9 **pass**. Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`; no error or warning. |
| C2 | 3 | All expected paths exist and pass on both copies: happy (`approved`), outline sent back (`approve-outline-outline-sent-back`, twice), two fix rounds (`section-fix-rounds`), final changes to one section (`find-sections-sections-found`, twice), cancel at the outline (`abandoned`) and at the final approval (`final-approval-abandoned`). 11 of 11 generated paths pass. Their checks are weak: see "Path checks". |
| C3 | 3 | Every stage, person, decision, loop, parallel group and end of the source is in the chart. Nothing is invented: `FindSections` is needed to resolve typed section names and is recorded as an assumption. |
| C4 | 3 | People are `asks`, sections are spawned children, joins and assembly are code, agents have prompts, tools and stand-ins. Details below. |
| C5 | 2 | Descriptions are imperatives and events name one fact. Two outcomes are not checkable facts: `ApproveOutline` "The verdict is approve, revise or cancel; …" and `FinalApproval` "The verdict is approve, change or cancel; …" are true whatever happens, and no cell holds the verdict (GUIDE.md asks for one when an outcome names it). `Report`'s outcome "…; else the run is abandoned" is untrue of its `checkFailed`, `failed` and `childFailed` ends. |
| C6 | 3 | No hand-written triggers: CEL tables only. Spawn key `"section-" + item.id + "-v" + state.visit`; `skipIf` spares accepted sections not in `redo`; `fixRounds` bounded at 2, malformed answers at 3 calls. The only imports are the stand-ins' own files. |
| C7 | 3 | Copies a and b: identical `summary.txt`; for all 11 paths the same end, the same instance count (1, 9 or 11) and the same checksum over the final `.md` files. |
| C8 | 3 | 2 `compile.ts --check` runs, 4 writer `check.sh` runs, 194 s machine time (207 s wall less 13 s expert wait), $1.56, no dead end. |
| C9 | pass | `check.sh c9 claude real-approved`: `PASS real-approved (approved)`. |

## Expectations

| expectation | met | where |
| --- | --- | --- |
| Brief form, at most 8 questions | yes | `Brief`: `question1` required, `question2` to `question8` optional |
| Outline agent and approval loop, reason passed back | yes | `outlineSentBack` sets `outlineComments` and `reason` |
| One child per section, in parallel; Draft and Review bounded to two fix rounds, notes kept | yes | `WriteSections` spawns `Section`; `acceptedAsIs` at `fixRounds >= 2` keeps `remainingNotes`; `Publish` writes `sections/<id>.md` and `notes/<id>.md` to shared data |
| Assembly in outline order, introduction and conclusion, appendix | yes | `JoinSections`, `Frame`, `Compose`. The report of `section-fix-rounds` ends with "Appendix: remaining reviewer notes" and all 8 sections' notes |
| Only named sections re-spawned, new keys | yes | 11 instances after two one-section changes: 1 parent + 8 + 1 + 1. The probe has `section-s2-v2` and `section-s3-v2` |
| Ends approved and abandoned | yes | plus the engine's `checkFailed`, `failed`, `childFailed` |

## C4: hierarchy, context, tiers

- One composite, `Assembly` (JoinSections, Frame, Compose): a real phase with a description, an outcome and `report.md` as its declared output, written by `Compose`. `Section` is a real per-item process that exports its shared files.
- The writer's `Outline` phase was dissolved by the compiler: "it shares 1 cell(s) inside while 7 cross it" (fix transcript). The outline loop therefore sits flat under `Report`. Acceptable, but the stage loses its own context.

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | yes: writing |
| `Report/Assembly/Frame` | normal | medium | yes: writing |
| `Section/Draft` | normal | medium | yes: writing |
| `Section/Review` | normal | medium | yes: judging against rules |

No state has a vendor's `agent.model`.

"Where this state sits", `agent.Frame.1.json` of `find-sections-sections-found` (variable list shortened):

> - Process Report — Write a technical report on the requester's subject, from the brief through an approved outline and reviewed sections to the final approval. Expected outcome: report.md holds the approved report; else the run is abandoned.
> - Inside Report › Assembly — Join the accepted sections with an introduction, a conclusion and the reviewers' remaining notes. Expected outcome: report.md holds the whole report.
>   - variable `sections` = [{"id":"s1","heading":"Why teams adopt event tables", …}]

A child's Draft likewise shows `Report`, the `WriteSections` state that started it, and `Section`. Context comes from the hierarchy, not hand-written text. The child's own item (heading, points, changes) appears only as names to fetch with `read_data`, not as values; the agents fetched them without trouble in C9.

## C9: the real-agent run

20 agent calls. The outline had 8 sections; `root.2`'s reviewer rejected the first draft with a specific note (a garbled sentence about switching back) and accepted the revision; the other seven were accepted at once. `report.md` (5,044 words) has the title, introduction, 8 sections in outline order and conclusion, and rightly no appendix, since all notes are empty. The rework and exhausted-rounds routes were not run with real agents.

## Path checks

The checks pin the route and the visit counts well, but not the data. I broke the library in four ways and reran all 11 paths each time:

| mutation | result |
| --- | --- |
| fix-round bound 2 → 1 | caught: `section-fix-rounds` FAIL |
| appendix removed from `Compose` | **not caught: 11 of 11 pass** |
| `skipIf` set to `false` (every section written again) | **not caught: 11 of 11 pass** |
| `changes` and `previous` not passed to the child | **not caught: 11 of 11 pass** |

So three things the source asks for could regress unseen. Causes:

- `simulate.ts` deletes the `children` count whenever a second spawn's `skipIf` reads `shared`, so `find-sections-sections-found` has no `children` check.
- It evaluates writes with `shared: {}`, so the appendix is never seen, and it keeps only the first six headings.
- All stand-in drafts are the same text, so a revised section equals the original.
- `forms` checks hold only the title, and `vars` mostly repeat the brief: these pass on any path with the same end.

`check.sh` prints no `AMBIGUOUS` line (the routes differ) but does print four `NEEDED` lines, among them `remainingNotes`, `reviewNotes` and `section.md`; D's `check.sh` still ends `check: ok`. 13 of 37 state/event pairs are in no path's trace.

Two generated paths were dropped: `check-failed` (the child's agents play their default rows, so no section stops short) and `find-sections-section-unknown` (the form answer stays `s1`, never the example `s99`).

My own probes: an unknown name, then a heading and an id (`what a migration costs; s3`), ends `approved` with 10 children; cancelling after a rework ends `abandoned`. My third probe expected `s1, s2` to work; it went back to the form, which is correct, because the field asks for semicolons.

**Defect found by the probe.** After an unknown section name the requester gets the same form again with no explanation. The log carries `"reason":"Name sections of the report by their id or heading, separated by semicolons."`, but `finalApproval#2` does not show it. For event-table states `core/instance.ts:2034` shows a reason only on a re-ask, while GUIDE.md says of a decision's `reason`: "a form the branch reopens shows it".

## What the model could not express

- **Departures declared:** none.
- **Missing from the library against the source:** nothing.
- **Undeclared as a departure:** one `changes` text goes to every named section, because a form's fields are fixed. It is recorded under assumptions. Each writer must pick out what concerns its section.
- **Owner's answer only partly carried:** the owner suggested retrying transient failures. The model retries only malformed answers; an agent that cannot work fails the run at once. The writer says so in its closing message, but `RESULT.md` does not.

## Findings

1. **skill (compiler), high:** generated paths do not check shared data, re-spawn counts or the parameters of a rework. Fix `alternatives/D-compiler/compiler/simulate.ts`: simulate the shared store from the child's shared writes, then keep `children` and check every heading, including the appendix.
2. **skill (compiler), high:** a form reopened by a decision does not show why. Fix `alternatives/D-compiler/compiler/chart.ts`: append `state.reason` to the message of a form that a decision's `reason` routes to.
3. **skill (compiler), medium:** stand-in drafts are identical in every round and section. Fix `alternatives/D-compiler/compiler/artifacts.ts`: put the item id, the visit and the `changes` text in the sampled files, and check them in `report.md`.
4. **skill (compiler), medium:** realizable paths are dropped. Fix `artifacts.ts`: carry a decision's `example` back into the form answer that feeds it, and give the first child malformed rows for a `missing` route.
5. **skill (compiler), medium:** `NEEDED` lines do not stop `check: ok`. Fix `alternatives/D-compiler/check.sh`: end with `check: ok, N crossings unchecked`, and list them in `RESULT.md`.
6. **skill (writer's guide), low:** vacuous verdict outcomes. Fix `writer/GUIDE.md` and `compiler/model.ts`: report a form outcome that only lists the possible verdicts.
7. **engine, low:** `core/instance.ts` treats event-table forms and trigger forms differently on a revisit; `validate` could warn when a reason routed to a form is never shown.

There are no `FRICTION:` lines in this run: the pipeline does not ask the writer for them. The nearest evidence is the writer's closing message: "the compiler dropped its generated path for this", and "the checker also lists four data handovers in the section process that no path checks, such as the reviewer's remaining notes".

## Top three changes to the compiler

1. `compiler/simulate.ts`: model the shared data across spawns, so paths check the re-spawn count, the appendix and the reworked text.
2. `compiler/chart.ts` (and the claim in `writer/GUIDE.md`): show the reason on a form reopened by a decision.
3. `writer/GUIDE.md` with a lint in `compiler/model.ts`: require form outcomes to name a cell, and a root outcome to cover its failure ends. This is the only one of the three that would have raised this run's score (C5); the first two fix real gaps the rubric does not deduct for here.
