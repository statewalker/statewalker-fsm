# Evaluation: s5-report-generation, f0 (Formalize3)

Everything was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
|---|---|---|
| C1 | 3 | Rerun: `validate: ok; build: ok`; `logs/check/validate.txt` says `valid: Report, Section`, with no warning. The model compiled at the session's commit (01b60470) gives the same library, byte for byte. |
| C2 | 3 | 17 of 17 paths pass on both copies. Every expected path is there: happy (`approved`), outline sent back (`approve-outline-outline-sent-back`), two fix rounds (`section-review-fixes-needed-twice`, `section-review-accepted-as-is`), change to one section (`find-sections-sections-found`), cancel (`approve-outline-abandoned`, `final-approval-abandoned`). |
| C3 | 3 | All five stages, the two approvals, the parallel sections, the two-round bound, the kept notes and the appendix are in the charts. The retries, `PublishUnreviewed` and the end `sectionFailed` come from the owner's answers (`logs/expert/`) and are marked as assumed. |
| C4 | 2 | Primitives are right: forms for the requester, `forEach` spawn with results in shared data, `Write` where files are written, code for joining. Lost point: the source's Outline phase is dissolved, `PublishUnreviewed` sits inside `Writing`, and the path checks miss three broken versions of the hand-over between parent and child (below). |
| C5 | 3 | Descriptions are imperatives, outcomes are checkable, each event names one fact. `MAPPING.md` Goals ties each process's ends to its outcome. |
| C6 | 3 | Rules are CEL tables, with no imports outside the generated stand-in player. Spawn key `section-<id>-v<visit>` (`processes/Report/process.fsm.json:820`). Loops without a person are bounded: `fixRounds` 2, `draftRetries` 2, `reviewRetries` 2, `rounds` 3 or 1. Raising the fix bound to 3 makes `section-review-accepted-as-is` fail, so the bound is held by a test. |
| C7 | 3 | Copies `a` and `b`: same ends, same instance counts and identical Markdown files for all 17 paths. |
| C8 | 2 | 4 compiles (validate attempts), 2 check runs, 1 fix, 2 question rounds, 4 agent calls. 464 s machine time without the expert's wait, $1.935. No dead end; 4 attempts is above the limit of 3 for full marks. |
| **Total** | **22 / 24** | |
| C9 | pass | `check.sh <copy> claude real-approved`: `PASS real-approved (approved)` in 38 s |

## Expectations

| Expectation | Met |
|---|---|
| Brief form, at most 8 questions | yes: `maxQuestions` defaults to 8; `CountQuestions` reopens the form |
| Outline with approval loop, reason passed back | yes: `outlineSentBack` sets `outlineComments` and a reason |
| One child per section, Draft and Review, two fix rounds, notes kept | yes |
| Assemble in outline order, introduction, conclusion, appendix | yes: `JoinSections`, `Frame`, `Compose` |
| Final approval; only named sections again, new keys | yes: `skipIf` and `-v<visit>`; 4 children over two redo rounds of s2 |
| Ends approved and abandoned | yes, plus `sectionFailed` (owner) and the engine's `failed`, `checkFailed` |

## Real agents (C9)

- **Session's path, `real-approved`:** ended `approved` with six agent calls, none sent back. The report has the title, introduction, both sections in order and conclusion; the sections cover their outline points; no appendix, since both notes files are empty.
- **Extra run, a change to s2 (a path I added in a scratch copy):** ended `approved` with one new child. The new s2 holds the worked example asked for. `Frame`'s second visit kept its old text and added one sentence to each file (second finding).

## Agent states

| State | Tier | Effort | Fit |
|---|---|---|---|
| `Report/ProposeOutline` | normal | medium | fits: writing against rules |
| `Report/Assemble/Frame` | normal | medium | fits: writing |
| `Section/Writing/Draft` | normal | medium | fits: writing |
| `Section/Writing/Review` | normal | medium | fits: judging against rules |

Each state sets its own; none names a vendor's model.

"Where this state sits", from the C9 run (`c/.home/real-approved/runs/d64794cf…/instances/root.2/jobs/agent.Review.1.json`):

> - Part of the process Report — Take a requester's brief through an approved outline and reviewed sections to an approved technical report. Expected outcome: report.md holds the report the requester approved; else the report is abandoned, or incomplete.md holds the finished sections and names the failed ones.
> - Started by its state Report › Sections — Write every section at the same time, or only the sections the requester named. Expected outcome: Every section's accepted text is in the shared data, sections/<id>.md, with its remaining notes in notes/<id>.md; a section the writer could not write is named in failed/<id>.md.
>   - variable `sections` = [{"id":"s1","question":"When does a cache help?","heading":"When Caching Pays Off","points":["What a cache is: a faster copy of data kept so the service can avoid repeating slow or costly work","Good candidates: data read far more oft … (value shortened)
>   - variable `redoSections` = [] — The ids of the sections to write again; empty when every section is to be written.
>   - variable `changeRequest` = "" — The changes the requester asks for in the named sections; empty before any are asked.
> - Process Section — Write one section of the report and have it reviewed until it is accepted. Expected outcome: sections/<id>.md in the shared data holds the accepted section, and notes/<id>.md the reviewer's remaining notes and a note when it was not reviewed, empty when there are none. A section the writer could not write is named in failed/<id>.md instead.
> - Inside Section › Writing — Draft the section and have it reviewed, revising until it is accepted or two rounds of fixes are spent; a draft the reviewer cannot review is accepted as it is. Expected outcome: section.md holds the accepted section and remainingNotes the reviewer's remaining notes, unless the writer's step failed three times.

The context comes from the ancestors' descriptions, outcomes and inputs. The prompt files still repeat the read and write lists that the run adds itself.

## Path checks

I broke copies of the library one fault at a time and reran the generated paths:

| Fault | Noticed |
|---|---|
| Fix bound 3 instead of 2 | yes, `section-review-accepted-as-is` |
| Every section redone, not only the named ones | yes, `find-sections-sections-found` (6 children, expected 4) |
| Outline comments not stored | yes, `approve-outline-outline-sent-back` |
| Sections joined in reverse order | **no**, 17 of 17 pass |
| `previous` always empty | **no**, 17 of 17 pass |
| `changes` always empty | **no**, 17 of 17 pass |

Routes, visits and child counts make the paths distinct. The `files` and `vars` checks add little: the approved paths share most of them. `check.sh` printed no `AMBIGUOUS` line. It does print two `NEEDED` lines (`stage`, `reviewNotes`) and 10 pairs no path takes.

## What the model could not express

`RESULT.md` lists no departures, and nothing the source asks is missing. Three things were lost on the way to the library:

- the Outline phase, which the model has and the compiler dissolved;
- the event `acceptedUnreviewed`, sent as `accepted`, so the parent cannot tell an unreviewed section by its end (its note does say so);
- the difference between "your answer was sent back" and "your inputs changed" when an agent state is visited again.

One owner's answer is only partly carried: "one failing section does not cancel the others" holds for a failed agent step, but a child that fails outright sends `childFailed`, which leaves `Sections` at once.

## Findings

1. **skill, medium.** Generated paths do not see the section content they carry. Draft plays one text for every section, visit and round (processes/Section/scripted/standins.json, the default row), so three broken copies of the library still pass 17 of 17 paths: sections joined in reverse order, the child's `previous` always empty, the child's `changes` always empty. paths/find-sections-sections-found.json proves that one child was respawned, not that its text changed. No AMBIGUOUS line is printed; the file and vars checks shared by the approved paths tell little.
   **Fix:** formalize3/compiler/artifacts.ts (outcomeRow, defaultRow): make sampled file text differ per spawned item and per visit, e.g. from {{heading}} and the visit. formalize3/compiler/simulate.ts (childChecks, final file checks): pin each child's start parameters on a redo, and one check on body.md that spans two consecutive sections, so that order is held.
2. **skill, medium.** A second visit to an agent is always told to fix only what the send-back names. On the redo loop Frame's second visit gets the requester's change to section s2 under 'How the previous visit ended', and its prompt ends 'When the run sent your last answer back ..., fix only what it names, keeping the rest' (processes/Report/prompts/Frame.md). MAPPING.md says introduction and conclusion are written anew each time. In an extra real run (change to s2) Frame kept its old text and added one sentence to each file. The result was sound, but a larger change could leave a stale introduction.
   **Fix:** formalize3/compiler/artifacts.ts:80: print that sentence only for the step's own `revise`; for a step re-entered through a loop say 'The inputs changed: do the work again from them'.
3. **skill, medium.** The owner is asked again what they just answered. Round 1's answer says 'up to 3 attempts'; round 2 then asks loop-exhausted for draftRetries and reviewRetries, whose src is '(assumed) the owner's answer: ...'. Round 2 did correct the reviewer's route, so its content was useful, but it cost a compile, and after both were answered RESULT.md 'Findings' still lists them as open. The current completeness.ts prints the same two ASK lines for the final model.
   **Fix:** formalize3/compiler/completeness.ts (loop-exhausted): skip a loop whose id is in the model's `answers`. Ask what follows the last retry together with the child-failure question in round 1.
4. **skill, low.** The Outline phase (propose, approve, revise until approved), a stage the source names, is dissolved: logs/data.txt 'PHASE Report/Outline: dissolved into its parent: it shares 1 cell(s) inside while 7 cross it'. Report's root is a flat list of eight states and one composite, and ProposeOutline's prompt has no phase context.
   **Fix:** formalize3/compiler/chart.ts (prunePhases): keep a phase that contains a complete loop (a send-back between its own steps), whatever its cell count.
5. **skill, low.** PublishUnreviewed writes the shared result inside the composite Writing, while Publish and RecordFailure do the same work outside it; Writing's outcome does not mention publishing. Section also lists the role requester, who has no step there.
   **Fix:** formalize3/writer/GUIDE.md (phases): steps that hand a result to the caller stand together, outside the working phase. formalize3/compiler/chart.ts: list only the roles a process's steps use.
6. **skill, low.** From reading the code, not run: on a redo, if a child fails outright (childFailed), KeepFinished finds the earlier sections/<id>.md and no failed/<id>.md, so incomplete.md lists that section as finished and names no failure. No generated path takes Sections:childFailed (RESULT.md: 'path sections-child-failed dropped').
   **Fix:** formalize3/writer/GUIDE.md (spawn): a write after childFailed must name the failed items from the children's status, not from shared files an earlier round may have left. Give the write step the failed items as data in formalize3/model.schema.json and compiler/chart.ts.
7. **skill, low.** Evidence from an earlier visit satisfies the check: Draft `drafted` and Frame `framed` pass on the old files when the agent changes nothing (logs/findings.json, stale-evidence). The finding is only a note.
   **Fix:** formalize3/compiler/chart.ts: on a revisit, require that at least one required file differs from the one the previous visit left, or send stale-evidence to the writer.
8. **skill, low.** One Fix round was spent on an incomplete example: FindSections' first example gave namedSections without sections (logs/check/layers.txt: 'expected sectionsFound, got sectionUnknown (namedSections="s2"; sections=absent)'). That file is left over from the first check and contradicts the final summary.
   **Fix:** Probably already addressed: commit 3121c0f1, after this session, lets the writer check the compiled library itself. formalize3/check.sh: remove logs/check before each run.

There is no session log with `FRICTION:` lines; the evidence quoted is from the generated files and `logs/`.

## Top three changes to the compiler

1. `formalize3/compiler/artifacts.ts` and `simulate.ts`: stand-in text that differs per item and visit, with checks on section order and on a redone child's parameters (C4).
2. `formalize3/compiler/completeness.ts`: do not ask again about a loop the owner has answered, and ask about the last retry in round 1. One compile fewer gives 3 validate attempts (C8 from 2 to 3).
3. `formalize3/compiler/chart.ts` (`prunePhases`): keep a phase that holds a whole loop, such as Outline (C4).

The `Frame` wording (`artifacts.ts:80`) would not change a score, but it is the fault that affects real reports.
