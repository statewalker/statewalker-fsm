# Evaluation: P4, s5-report-generation (alternative D, the compiler)

Rerun on fresh copies with a frozen copy of the skill's scripts. Total **23 / 24**, C9 **pass**.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: Report, Section`, no warnings. `cli build --home <tmp>` exits 0 for both processes. |
| C2 | 3 | 13 of 13 scripted paths `PASS` in both copies. All five expected paths are covered: happy (`approved`), outline sent back (`approve-outline-outline-sent-back`, twice), two fix rounds (`section-fix-rounds`), changes to one section (`approve-report-changes-asked`, twice), cancel (`approve-outline-abandoned`, `approve-report-abandoned`). Their checks are weak: see "Path checks". |
| C3 | 3 | Every stage, person, loop and end of the source is in the chart, and `MAPPING.md` agrees with it. Eight question fields; one section per question checked word for word (`processes/Report/process.fsm.json:498`); two fix rounds, then `acceptedAsIs` with the notes kept (`processes/Section/process.fsm.json:331`); appendix only when notes remain (`Report:1146`); only the named sections are redone (`Report:729`). `sectionUnknown` is an assumption the folder declares, not an invention. Two defects outside the source's text are findings 2 and 4. |
| C4 | 3 | See "Primitives, hierarchy, tiers". |
| C5 | 3 | Descriptions are imperatives; outcomes are facts in named cells or files; events name one fact and its sender. `Writing` gets `draft` and `remainingNotes` from its leaves, `Assembling` gets `report.md`. |
| C6 | 3 | No hand-written triggers or handlers: CEL event tables, one event at a time, first match. Spawn keys are fixed per visit (`section-<id>-v<visit>`, `Report:718`). The loops with no person are bounded (`rounds.max` 3; `fixRounds` 2). |
| C7 | 3 | Copies `a` and `b`: same ends, instance counts, `.md` file sets and `.md` contents on all 13 paths. |
| C8 | 2 | 5 validate attempts (`LOG.md:13`; 3 + 1 + 1 in `logs/p/costs.json`), 191 s of machine time, $1.42. One loose end: the dropped `check-failed` path, "cause not found" (`logs/p/p4r2-transcript.txt`). |
| C9 | pass | `check.sh <copy> claude real-approved`: `PASS real-approved (approved)`. |

## C9

Six agent calls, all first-attempt passes: Outline, two Draft, two Review, Frame. The files match the outcomes: `report.md` has the title, introduction, both sections in outline order and the conclusion; both notes files are empty, so there is no appendix. Both reviewers accepted at once, so the real run took no fix round and no change request.

## Primitives, hierarchy, tiers

People are `asks`; per-section work is a spawned child; joining and assembling are code; results return through shared `sections/*.md` and `notes/*.md`; the join waits for every child. The source has no waits, so there are no timers. No agent needs `Write`: each returns variables.

| agent state | tier / effort | fit |
| --- | --- | --- |
| `Report/Outline` | normal / medium | yes, structured writing |
| `Report/Assembling/Frame` | normal / medium | yes, writing |
| `Section/Writing/Draft` | normal / medium | yes, writing |
| `Section/Writing/Review` | normal / medium | yes, judging against rules |

No vendor `agent.model` anywhere. The composites are `Section/Writing` (the draft and review loop) and `Report/Assembling` (join, frame, assemble). Each has one purpose, a description, an outcome and declared outputs.

Agents get their context from their ancestors. From `section-fix-rounds`, `root.1/jobs/agent.Draft.2.json`:

> ## Where this state sits
> - Part of the process Report — Take a requester's subject and questions through an approved outline and reviewed sections to an approved technical report. […]
> - Started by its state Report › WriteSections — Have every section written and reviewed at the same time; after a change request, only the named ones. […]
> - Process Section — Write one section of the report and have it reviewed until it is accepted. […]
> - Inside Section › Writing — Draft the section and have it reviewed, revising until accepted or two rounds of fixes are spent. […]

The reviewer's notes arrive under "How the previous visit ended". The compiled prompt then repeats the inputs under "What to read", which the engine has already shown with their values.

## Path checks

There are no `AMBIGUOUS` lines, and route or visit counts tell the paths apart. What the paths should prove about data is mostly not checked:

- `approve-report-changes-asked` has no `children` check, so respawning every section would also pass. The run made 4 children (2 + 1 + 1), which is right.
- `section-fix-rounds` does not check the appendix or notes. The run's `report.md` does hold `## Appendix: remaining reviewer notes`.
- `section-accepted` and `section-fix-rounds` differ only in one route entry.
- The `forms` check is the title alone and the `vars` check is nearly the same on every approved path: vacuous there. The brief and outline shown are never checked.
- The Draft stand-in returns the same text for every section, visit and redo, so no path can show a revision or a redone section.
- `check.sh` reports 5 `NEEDED` crossings (`id`, `heading`, `draft`, `remainingNotes`, `reviewNotes`) and 12 `unproved` route pairs.

## Probes I added (on a copy)

- **One section's Draft malformed three times:** `ended (checkFailed)`, with the other section accepted. The route the pipeline dropped as not shown to work does work.
- **Changes to sections `1, 9`, approved on the second form:** `ended (approved)`, 3 children, section 1 rewritten and section 2 kept. Section 9 does not exist and was ignored without a word.

## What the model could not express

`departures` is empty, and the library lacks nothing the source asks for. Two limits are recorded only as assumptions: changes are one text for all the named sections (forms are flat), and the model has no field for checking data inside a child.

## Findings

1. **skill (compiler), high: child data and one-section redos are not checked.** `compiler/artifacts.ts` leaves out the child count when a spawn has `skipIf` (`!sp.skipIf`) and generates no check on a child's shared files. Fix: evaluate `skipIf` in the replay to emit `children`, make agent samples differ by item and visit, and check the last draft, the notes and the appendix in `report.md`.
2. **skill (compiler), medium: a `childFailed` route to another end is ignored but reported as done.** `model.json:505` sends `childFailed` to `failed`; `RESULT.md:48` says "sent as failed"; the chart ends `childFailed` (`Report:175`). `normalizeEvents` in `compiler/model.ts` deletes the `next` entry, but the engine still sends its own event. Fix: do not rename engine events; refuse such a route in `--check`, or compile a real one.
3. **skill (compiler), medium: a `missing` path can never pass when the child's route runs through agents.** `compiler/artifacts.ts` works out the failing child's route but emits only its form answers, then notes "Section's agents play their default rows". Fix: emit the first item's agent rows, keyed by the item's parameter.
4. **skill (writer's guide), medium: a partly unknown list is accepted.** `redo` keeps the names it knows and drops the rest. Fix: in `writer/GUIDE.md`, for a form field naming items of a list, require every name to match, else ask again saying which one did not.
5. **skill (compiler), low: prompts repeat their inputs** ("What to read" after the engine's "Inputs"). Fix: drop that section in the compiler's prompt writer.
6. **skill (driver), low: `LOG.md:14` counts 2 check runs by the writer, who ran none.** `p4r2` only read `check.sh`, and its closing message says it did not run the checks. Fix: count executions, not commands that mention the file name.

The session has no `FRICTION:` lines. The writer's closing messages are the nearest: "The generated paths don't follow data inside a section's own process, and I found no model field that would add such a check" and "this route is not shown to work".

## Top three changes to D

1. `compiler/artifacts.ts`: check child counts and child data; samples that differ by item and visit (finding 1).
2. `compiler/model.ts`: make `next.childFailed` real or refuse it (finding 2).
3. `compiler/artifacts.ts`: stand-in rows for the `missing` route (finding 3).

Only C8 lost a point. Change 3 removes its loose end, but 5 validate attempts would still score 2. The other two make the C2 and C3 scores rest on the generated paths instead of on the evaluator's reading.
