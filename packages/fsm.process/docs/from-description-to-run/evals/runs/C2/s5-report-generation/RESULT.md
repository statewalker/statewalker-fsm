# RESULT: Writing a technical report

## Processes

- **`TechnicalReport`** (the run, started by the requester; no start parameters): takes a brief to an approved report. Ends: `approved`, `abandoned` (`status` says where the requester cancelled), `failed`. Spawns `ReportSection`.
  - `GiveBrief`: form for the subject, the audience and one to eight questions.
  - `ProposeOutline`: the assistant proposes or revises the outline.
  - `ApproveOutline`: the requester approves, sends back with comments, or cancels.
  - `WriteSections`: one `ReportSection` child per section at the same time; after a request for changes, only the named sections.
  - `Assemble` (composite): `JoinSections` joins the sections, `WriteFrame` has the assistant write the introduction and the conclusion, `ComposeReport` writes `report.md` with its appendix.
  - `ApproveReport`: the requester approves, asks for changes to named sections, or cancels.
- **`ReportSection`** (child, spawns nothing): writes one section. Ends: `accepted`, `acceptedWithNotes`, `failed`.
  - `DraftSection` (writer), `ReviewSection` (reviewer), `CheckRounds` (decision: two rounds of fixes), `ReviseSection` (writer), `KeepSection` (writes shared `sections/<id>.md` and `notes/<id>.md`).

Every leaf is an events table; there is no trigger or handler code. The only code is the copied stand-in player. The Designer ran the check script twice while building: the first run found 3 warnings and 3 rule findings, all fixed; the second was clean. `validate` was run only as part of those checks.

## Owner answers

| id | answer | honoured by |
| --- | --- | --- |
| q1 | The section is reviewed once more after the second fix. No notes then: accepted without notes; else accepted as it is with that review's list. No third fix. | `ReviseSection` `revised` always goes to `ReviewSection`; `CheckRounds` sends `roundsUsed` at `fixes` 2; `KeepSection` ends `accepted` or `acceptedWithNotes` |
| q2 | The report ends failed, is never assembled with a section missing, and has no recovery step. | `WriteSections` `failed` ends the run; `sectionsAccepted` needs every child accepted |
| q3 | Cancelling at the brief ends the report abandoned. | `GiveBrief` declined: `abandoned`, `status` "cancelled at the brief" |
| q4 | Changes can be asked only of the outline's sections; the introduction and the conclusion are written again at each assembly. | `ApproveReport`'s `changesAsked` rule accepts only section ids of the outline; every assembly passes through `WriteFrame`, whose prompt asks for both anew (see Findings left) |

## Ambiguities and decisions

- **"go through step 3 again"**: the whole step, so each pass has its own two rounds of fixes, and its notes replace the earlier ones.
- **"asks for changes"**: the writer starts from the current text and the requested change, and the reviewer also checks that the change was made.
- **"one section per question" against comments asking for more or fewer sections**: one section per question holds; comments may change the title, headings, bullets and order.
- **"up to eight questions"**: at least one is needed; none, or more than eight, is asked again.
- **"sends it back with comments"**: a send-back without comments is asked again.
- **"named sections"**: forms have no lists, so the requester writes one line per section, `s2: the change`; the form lists each id with its heading. Any line that names no section, or gives no change, has the form asked again.
- **Brief**: a form after the start, not start parameters.
- **Cancel**: only at the two approvals (and the brief, q3), by choosing `cancel` or declining the form; not while agents work.
- **Appendix**: left out when no section has remaining notes.
- **"until it is approved"** and changes at the final approval: no limit on rounds.
- **Failed section**: `WriteSections` routes no `childFailed`; the engine commits an unrouted one as `failed`, the end q2 asks for, without an extra state.
- **Malformed agent output** (engine): sent back, then `failed` on the third; these calls do not count as rounds of fixes.
- **Added formatting rule**: section, introduction and conclusion texts are pasted under level-2 headings, so no line may start with `# ` or `## `. This also applies inside code blocks, where such a line must be indented.

## Outside resources

None: the source names no outside system, so there is no `fixtures/` folder and no fake.

## Departures

None that change a route. One check is weaker than its sentence: the table does not verify that the introduction and the conclusion were rewritten at a re-assembly (first item below).

## Findings left

The Reviewer accepted the library with three minor findings; none was fixed, as the library is reported as it was judged.

- **Rewriting the introduction and the conclusion rests on the prompt** (open): `framed` checks that both files hold text and their heading levels, so files left from the earlier assembly would pass.
- **No saved path has more than one section** (open): the generated brief holds one question. The Reviewer reports running a three-question brief with a change to `s2` on a throwaway copy, layer checks off: it ended `approved`, started 3 children and then 1, and kept the outline order, with `s2`'s note in the appendix. That path is not in the work folder.
- **No path runs the `revise` or `failed` routes of the section agents, or a failed section** (open): covered by routes and rule cases only.
- **18 `paths-needed` notes** (contested): no path checks the data crossings where they are used. This design writes no path files, and the generated ones pin only routes and visits; the data flow is proved statically (`dataflow: ok`).

## Untested

- **Real agents**: no `real-*` path was run (step 5b not done). The quality of outlines, sections, reviews, introductions and conclusions, and whether agents follow the prompts, is unmeasured.
- **Rules no check can judge**: that a section says its bullet points and suits its audience (left to the reviewer agent), that a revision fixes the notes, that a revised outline follows the comments.
- **Agent failure and malformed output**: the `revise` and `failed` routes of every agent state, and a failed section, never ran.
- **Several sections in one run**, and redoing one while keeping the others: not in the saved paths; only the Reviewer's unsaved run shows it.
- **Stand-ins**: rows are keyed on inputs only, none on `path`.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (ReportSection 14 pairs, 6 covering routes; TechnicalReport 21 pairs, 10 covering routes)
cases: ok (13 table leaves, 4684 cases, 16 from cases.json)
paths-needed: 18 crossings, 18 no path checks
dataflow: ok (53 required reads checked on every route)
covering routes of TechnicalReport (10; 8 smoke paths):
  GiveBrief:briefGiven → ProposeOutline:outlineProposed → ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteFrame:revise → Assemble/WriteFrame:framed → Assemble/ComposeReport:assembled → ApproveReport:approved
  GiveBrief:reask → GiveBrief:abandoned
  GiveBrief:briefGiven → ProposeOutline:revise → ProposeOutline:outlineProposed → ApproveOutline:abandoned
  GiveBrief:briefGiven → ProposeOutline:outlineProposed → ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteFrame:framed → Assemble/ComposeReport:assembled → ApproveReport:changesAsked → WriteSections:failed
  GiveBrief:briefGiven → ProposeOutline:outlineProposed → ApproveOutline:sentBack → ProposeOutline:outlineProposed → ApproveOutline:abandoned
  GiveBrief:briefGiven → ProposeOutline:outlineProposed → ApproveOutline:reask → ApproveOutline:abandoned
  GiveBrief:briefGiven → ProposeOutline:revise → ProposeOutline:revise → ProposeOutline:failed
  GiveBrief:briefGiven → ProposeOutline:outlineProposed → ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteFrame:revise → Assemble/WriteFrame:revise → Assemble/WriteFrame:failed
  GiveBrief:briefGiven → ProposeOutline:outlineProposed → ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteFrame:framed → Assemble/ComposeReport:assembled → ApproveReport:abandoned
  GiveBrief:briefGiven → ProposeOutline:outlineProposed → ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteFrame:framed → Assemble/ComposeReport:assembled → ApproveReport:reask → ApproveReport:approved
rule cases (one per leaf and event):
  ReportSection/DraftSection:revise ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"drafted","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answer
  ReportSection/DraftSection:drafted ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"drafted","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answer
  ReportSection/ReviewSection:revise ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"accepted","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answe
  ReportSection/ReviewSection:accepted ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"accepted","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answe
  ReportSection/ReviewSection:fixesListed ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"fixesListed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"An
  ReportSection/CheckRounds:roundsLeft ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading"
  ReportSection/CheckRounds:roundsUsed ← {"fixes":2}
  ReportSection/ReviseSection:revised ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"revised","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answer
  ReportSection/ReviseSection:revise ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"other","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answer 1
  ReportSection/KeepSection:accepted ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading"
  ReportSection/KeepSection:acceptedWithNotes ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading"
  TechnicalReport/GiveBrief:briefGiven ← brief answered {"subject":"x","audience":"x","questions":"x"}
  TechnicalReport/GiveBrief:abandoned ← brief declined
  TechnicalReport/GiveBrief:reask ← brief answered {"subject":"  ","audience":"x","questions":"x"}
  TechnicalReport/ProposeOutline:revise ← {"subject":"x","audience":"x","questions":[],"questionCount":1,"comments":"x","event":"outlineProposed","status":"cancelled at the outline"}
  TechnicalReport/ProposeOutline:outlineProposed ← {"subject":"x","audience":"x","questions":[],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x","sections":[],"status":"cancelled at the outline"}
  TechnicalReport/ApproveOutline:approved ← outline answered {"decision":"approve","comments":""}
  TechnicalReport/ApproveOutline:abandoned ← outline answered {"decision":"cancel","comments":""}
  TechnicalReport/ApproveOutline:reask ← outline answered {"decision":"sendBack","comments":""}
  TechnicalReport/ApproveOutline:sentBack ← outline answered {"decision":"sendBack","comments":"x"}
  TechnicalReport/WriteSections:sectionsAccepted ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading"
  TechnicalReport/WriteSections:failed ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading"
  TechnicalReport/JoinSections:joined ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading"
  TechnicalReport/WriteFrame:revise ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"framed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answer 
  TechnicalReport/WriteFrame:framed ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"framed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading":"Answer 
  TechnicalReport/ComposeReport:assembled ← {"subject":"x","audience":"x","questions":["x"],"questionCount":1,"comments":"x","event":"outlineProposed","title":"x: a technical report (as asked: x)","sections":[{"id":"s1","question":"x","heading"
  TechnicalReport/ApproveReport:approved ← report answered {"decision":"approve","changes":""}
  TechnicalReport/ApproveReport:abandoned ← report answered {"decision":"cancel","changes":""}
  TechnicalReport/ApproveReport:reask ← report answered {"decision":"changes","changes":""}
  TechnicalReport/ApproveReport:changesAsked ← report answered {"decision":"changes","changes":"s1: Estimate the yearly cost: one figure."}
smoke: 8 path(s) generated: smoke-TechnicalReport-abandoned, smoke-TechnicalReport-abandoned-2, smoke-TechnicalReport-abandoned-3, smoke-TechnicalReport-abandoned-4, smoke-TechnicalReport-approved, smoke-TechnicalReport-approved-2, smoke-TechnicalReport-abandoned-5, smoke-TechnicalReport-approved-3
  NEEDED      ReportSection: var fixes (DraftSection, ReviseSection → CheckRounds, ReviseSection): no path checks it where it is used
  NEEDED      ReportSection: var reviewedText (ReviewSection → ReviseSection): no path checks it where it is used
  NEEDED      ReportSection: var notes (ReviewSection → ReviseSection, KeepSection): no path checks it where it is used
  NEEDED      ReportSection: file section.md (DraftSection, ReviseSection → ReviewSection, ReviseSection, KeepSection): no path checks it where it is used
  NEEDED      TechnicalReport: var subject (GiveBrief → ProposeOutline, WriteSections, WriteFrame): no path checks it where it is used
  NEEDED      TechnicalReport: var audience (GiveBrief → ProposeOutline, WriteSections, WriteFrame): no path checks it where it is used
  NEEDED      TechnicalReport: var questions (GiveBrief → ProposeOutline, WriteFrame): no path checks it where it is used
  NEEDED      TechnicalReport: var questionCount (GiveBrief → ProposeOutline): no path checks it where it is used
  NEEDED      TechnicalReport: var comments (GiveBrief, ApproveOutline → ProposeOutline, ApproveOutline): no path checks it where it is used
  NEEDED      TechnicalReport: var title (ProposeOutline → ApproveOutline, WriteFrame, ComposeReport): no path checks it where it is used
  NEEDED      TechnicalReport: var sections (ProposeOutline → ApproveOutline, WriteSections, JoinSections, ComposeReport, ApproveReport): no path checks it where it is used
  NEEDED      TechnicalReport: var changes (ApproveOutline, ApproveReport → WriteSections, ApproveReport): no path checks it where it is used
PASS       smoke-TechnicalReport-abandoned-2 (abandoned)
PASS       smoke-TechnicalReport-abandoned-3 (abandoned)
PASS       smoke-TechnicalReport-abandoned-4 (abandoned)
PASS       smoke-TechnicalReport-abandoned-5 (abandoned)
PASS       smoke-TechnicalReport-abandoned (abandoned)
PASS       smoke-TechnicalReport-approved-2 (approved)
PASS       smoke-TechnicalReport-approved-3 (approved)
PASS       smoke-TechnicalReport-approved (approved)
mapping: ok
hard: 0
advisory: 0
```

## Sequence

`cli sequence processes`:

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>Person: GiveBrief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (audience, comments, questionCount, questions, sections, subject, title)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, sections, title
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+ReportSection: WriteSections spawns ReportSection (subject, audience, id, question, heading, bullets, change, currentText)
      ReportSection->>ReportSection_agent: DraftSection (section.md, audience, bullets, change, currentText, heading, question, subject)
      ReportSection_agent-->>ReportSection: section.md, DraftSection_rounds, fixes
      ReportSection->>ReportSection_agent: ReviewSection (section.md, audience, bullets, change, heading, question)
      ReportSection_agent-->>ReportSection: ReviewSection_rounds, notes, reviewedText
      ReportSection->>Shared: KeepSection writes sections/*.md
      ReportSection->>Shared: KeepSection writes notes/*.md
      ReportSection->>ReportSection_agent: ReviseSection (section.md, audience, bullets, change, fixes, heading, notes, question, reviewedText, subject)
      ReportSection_agent-->>ReportSection: section.md, ReviseSection_rounds, fixes
      Note over ReportSection: again: CheckRounds —roundsUsed→ KeepSection
      Note over ReportSection: again: ReviseSection —revised→ ReviewSection
    ReportSection-->>-TechnicalReport: failed | accepted | acceptedWithNotes (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteFrame (body.md, conclusion.md, introduction.md, audience, questions, subject, title)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, WriteFrame_rounds
  Shared-->>TechnicalReport: ComposeReport reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveOutline —sentBack→ ProposeOutline
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
```

## Review

Verdict: `accepted`.

- **design** No shipped path has more than one section (the generated brief holds one question), so no kept path shows that several sections are written together or that only the named one is redone. The reviewer ran a 3-question brief with a change to s2 on a throwaway copy, with layer checks off: it passed, ended approved, started 3 children and then 1 more, and the report kept the outline order with s2's remaining note in the appendix. That path is not saved in the work folder. Fix: Add a paths/<name>.json with a three-question brief, approval of the outline, the change 's2: Estimate the yearly cost.' and approval of the report, with a children check. (minor)
- **design** processes/TechnicalReport Assemble/WriteFrame: the 'framed' rule checks only that introduction.md and conclusion.md are non-blank with no '# ' or '## ' headings. On a re-assembly, the files of the earlier assembly would pass unchanged, so writing them anew (q4) rests on the prompt alone. Fix: If this should be enforced, clear or keep the previous texts on entry and require the new ones to be written in this visit. (minor)
- **design** No path runs the revise or failed routes of DraftSection, ReviewSection and ReviseSection, or a failed section under WriteSections; they are covered by routes and rule cases only. The contested reason (no path files written in this visit; 18 paths-needed notes, data flow proved statically) is fair. Fix: State this in RESULT.md. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
