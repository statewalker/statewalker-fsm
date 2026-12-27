# Evaluation: s5-report-generation, P3 (alternative D, the compiler)

Total: **23 / 24**. C9: **pass**.

Everything was rerun with a frozen copy of the skill's scripts on two fresh copies of the work folder (`a`, `b`), a third copy for the real-agent run, and three altered copies to test what the path checks catch. `R` is `processes/Report/process.fsm.json`, `S` is `processes/Section/process.fsm.json`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; `cli validate --strict processes` prints `valid: Report, Section`, no warnings. |
| C2 | 3 | 12 of 12 scripted paths PASS on both copies (`exit 0`), and every expected path is there. Two of them check too little (see "Path checks"). |
| C3 | 3 | Every stage, decision, person and end of the source is in the chart. Additions: a decline at the brief (the expert's answer `cancel-at-brief`) and `sectionUnknown` (a stated assumption). The engine's failure ends are marked as such in `MAPPING.md`. |
| C4 | 3 | Right primitives, sound hierarchy, fitting tiers (see "C4"). Minor: `Section` lists the role `requester` (S:5), who does nothing there. |
| C5 | 2 | Descriptions, outcomes and events are good, but `sectionUnknown` states something false when the changes text is missing, and `MAPPING.md` Goals covers only the two processes, not the composites `Assembling` and `Writing` (see "C5"). |
| C6 | 3 | Ordered tables, one event each. Spawn keys are fixed per visit (`section-<id>-v<visit>`). Loops without a person are bounded: 2 fix rounds (S:329, S:337) and 3 calls per agent state. The only code is the stand-in player, which imports two JSON files. One weakness: an unchanged draft passes (finding 3). |
| C7 | 3 | All 12 `*.trace.json` are identical between `a` and `b`; child instances and the content of every produced `.md` file match on each path. |
| C8 | 3 | From `LOG.md`: 3 `compile.ts --check` runs, 4 `check.sh` runs, no dead end; 188 s machine time, 3 agent calls, $1.12. |
| C9 | pass | `real-approved` ended `approved` with 6 real agent calls. |

## C2: expected paths

| Expected | Path | Result |
| --- | --- | --- |
| Happy path | `approved` | PASS |
| Outline sent back | `approve-outline-outline-sent-back` (sent back twice) | PASS |
| Two fix rounds | `section-fix-rounds` | PASS; the report has the appendix with `Review notes 3` for both sections |
| Final changes to one section | `approve-report-changes-asked` (twice, section 2) | PASS; the jobs are `section-1-v1`, `section-2-v1`, `section-2-v2`, `section-2-v3`, so section 1 is not rewritten |
| Cancel | `approve-outline-abandoned`, `approve-report-abandoned`, `abandoned` (brief) | PASS |

The end `checkFailed` has no path. Its generated path was dropped as speculative: `check-failed: NOT ENDED (expected checkFailed; waits on nothing: Report/ApproveReport)`. It carries the expert's first answer (a section that never comes back stops the run), so that answer is only checked by the static route and rule layers.

## Path checks

No `AMBIGUOUS` line on either copy: visits or routes tell the paths apart. But two source rules are not pinned. I broke each one on a copy, and **all 12 paths still passed**:

| Change to the chart | Effect on the run | `check.sh` |
| --- | --- | --- |
| `spawn.skipIf` removed from `WriteSections` | the changes path spawns 6 children instead of 4: every section is rewritten each time | 12 PASS, exit 0 |
| Appendix removed from `Assemble` | no appendix in `section-fix-rounds`' `report.md` | 12 PASS, exit 0 |

Why:

- `approve-report-changes-asked.json` has no `children` check. `simulate.ts:127` drops the count when `skipIf` reads shared data on a later visit.
- `section-fix-rounds.json` checks the same five `report.md` strings as `approved.json`. No path file mentions `Appendix`.
- Every `forms` check is the same report title, so none of them tells paths apart. Most `vars` checks are also shared.
- The generated change request is incoherent: `sections: "2"` with `changes: "Section 1: add a short worked example."`

The checker hinted at this. It lists `remainingNotes`, `reviewNotes`, `draft.md` and the parameters `id` and `heading` as `NEEDED … no path checks it where it is used`.

## C4: primitives and hierarchy

- **People, code, children.** The requester's steps are `asks`; joining and assembling are code; each section is a child, spawned together; results come back through shared `sections/<id>.md` and `notes/<id>.md`.
- **Composites.** `Assembling` (R:725) joins, frames and assembles, and declares the output `report.md`. `Writing` (S:61) is the draft and review loop, and declares `draft.md` and `remainingNotes`. Both have one purpose, a description and an outcome, and their leaves write the declared outputs.
- **Tools.** `Write` is given only to `Draft`, the only agent state that writes a file.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Report/Outline` | normal | medium | good (writing) |
| `Report/Assembling/Frame` | normal | medium | good (writing) |
| `Section/Writing/Draft` | normal | medium | good (writing) |
| `Section/Writing/Review` | normal | medium | good (judging against rules) |

No state has `agent.model`. The real run used `claude-sonnet-5-6` for all four.

"Where this state sits", from `section-fix-rounds`, `root.1/jobs/agent.Draft.2.json` (variable lists shortened):

> - Part of the process Report — Take a requester's subject and questions through an approved outline and reviewed sections to an approved technical report. Expected outcome: report.md holds the report the requester approved; else the report is abandoned.
> - Started by its state Report › WriteSections — Have every section written and reviewed at the same time; after a change request, only the named ones. […]
> - Process Section — Write one section of the report and have it reviewed until it is accepted. […]
> - Inside Section › Writing — Draft the section and have it reviewed, revising until accepted or two rounds of fixes are spent. Expected outcome: draft.md holds the accepted section and remainingNotes the notes still open.

The context comes from the ancestors, not from hand-written text. The "What to read" part of each generated prompt does repeat the "Inputs" list the engine already gives.

## C5: the false event

I answered the final approval with `verdict: changes`, `sections: "2"` and no `changes` text. The run took `ApproveReport -sectionUnknown-> ApproveReport` with the reason "Name at least one section of the report, by its number or heading.", although a section was named. The event's description, "asked for changes without naming a section of the report", is false there. The right message, "Name the sections to change and say what to change.", never appears in that run: `changesAsked` (R:1251) does not hold without the text, and the broader `sectionUnknown` (R:1262) catches the answer first.

## C9: the real agent

`check.sh c9 claude real-approved` printed `PASS real-approved (approved)`. The files meet the outcomes:

- the outline has one section per question, with bullet points;
- both sections cover their bullets, pitched at the stated audience, without repeating their own heading;
- the introduction and the conclusion rest on the sections;
- both notes files are empty, so there is no appendix.

Both reviewers accepted the first draft, so no real agent went through the fix loop. Content remark: the agents read "event table" as a database table, which the generated example subject leaves open.

## What the model could not express

`RESULT.md` says `Departures: None`. These should have been recorded:

- **Per-section changes.** A form has flat fields, so one text serves all named sections (recorded as an assumption).
- **A list of questions.** The brief is eight fixed text fields, `question1` to `question8`; this works but is not noted.
- **A revision that changes nothing.** The check cannot see whether `draft.md` changed since the last visit. The P4 follow-up recorded this as a departure; this run did not.
- **One failing child.** It ends the whole run (`childFailed`), and nobody was asked whether that is right.

The library lacks nothing the source asks for.

## Findings

No `FRICTION:` lines exist, since no session followed the skill. "Compiler" findings use the target `skill`, as the format has no other. `D/` is `alternatives/D-compiler/`.

1. **High, compiler.** The generated paths do not check the two behaviours their loops exist for. Fix: in `D/compiler/simulate.ts`, count children on a later visit by treating earlier accepted children's shared files as present, and add the literal lines of a conditional block (here `## Appendix`) to `files` when a loop is exhausted, and their absence elsewhere.
2. **Medium, writer's guide.** An answer with a broad `when` swallows an earlier answer whose `require` failed, so the person gets the wrong reason. Fix: in `D/compiler/model.ts`, report a later answer that also matches when an earlier answer's `require` is blank; in `D/writer/GUIDE.md` (form), say to exclude it.
3. **Medium, compiler.** An unchanged draft passes as a revision. In `section-fix-rounds` the second and third `Draft` calls wrote no file (`"files": []`) and still sent `drafted`. Fix: run `D/compiler/completeness.ts` (its `stale-evidence` check finds this) from `compile.ts --check`, and have `D/compiler/chart.ts` add a changed-since-last-visit condition to such outcomes.
4. **Medium, compiler.** The `checkFailed` path is dropped because its children play their default rows. Fix: in `D/compiler/artifacts.ts`, generate malformed rows for one child on a `missing` route.
5. **Low, compiler.** Sampled answers can contradict each other (section 2, "Section 1: …"). Fix: in `D/compiler/artifacts.ts`, take a decision's fields from one example; in `D/model.schema.json`, allow an `example` for a whole answer.
6. **Low, compiler.** `MAPPING.md` Goals leaves out the composites. Fix: in `D/compiler/docs.ts`, add a row per phase naming the leaves that write its outputs.
7. **Low, compiler.** The role that starts the run is added to every process. Fix: in `D/compiler/chart.ts:376`, add it to the root process only.

## The three changes that matter most

Only the second and the `MAPPING.md` fix (finding 6) touch a point lost here. The other two would make the C2 and C6 scores mean more.

1. `D/compiler/simulate.ts`: pin the child count and the loop's visible result on generated paths (finding 1).
2. `D/writer/GUIDE.md` and `D/compiler/model.ts`: catch answers that swallow a failed `require` (finding 2).
3. `D/compiler/compile.ts`: run `completeness.ts` in `--check`, so stale evidence and the child-failure question reach the writer (finding 3).
