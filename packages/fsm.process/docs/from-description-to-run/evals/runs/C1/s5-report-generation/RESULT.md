# Result: writing a technical report

## Processes

- **`TechnicalReport`** (the run): takes a requester's brief to an approved report. It has no start parameters and spawns `WriteSection`.
  - `Brief`: the requester gives the subject, the audience and one to eight questions.
  - `ProposeOutline`: the assistant proposes the outline, or revises it from the requester's comments.
  - `ApproveOutline`: the requester approves, sends back with comments, or cancels.
  - `WriteSections`: one `WriteSection` child per section, all at once; after a change request, only for the named sections.
  - `Assemble`, a composite: `JoinSections` (code), `WriteFraming` (the assistant's introduction and conclusion), `ComposeReport` (code, with the appendix).
  - `ApproveReport`: the requester approves, asks for changes to named sections, or cancels.
  - Ends: `approved`, `abandoned`; engine ends `failed` (the assistant failed) and `childFailed` (a section failed).
- **`WriteSection`** (one section): `DraftSection` (writer), `CheckSection` (reviewer), `DecideRound` (fix rounds made, against two), `ReviseSection` (writer), `PublishSection` (code: the text and its remaining notes, to the shared data). It spawns nothing.
  - Ends: `accepted`, `acceptedAsIs`; engine end `failed`.

Every state is an events table; there is no trigger or handler code. All agent states run at tier `normal`, effort `medium`.

## Owner answers

| id | answer | honoured by |
| --- | --- | --- |
| q1 | Cancelling at the brief ends the run `abandoned`, as at the other two steps. The owner's choice; the source does not state it. | `Brief`, rule `abandoned` (form declined) |
| q2 | At most two fixes and three checks. The third check never leads to another fix; the section is accepted with the notes still open, or none. | `CheckSection`; `DecideRound` (`fixRounds` against `maxFixRounds`, 2); `PublishSection`, ends `accepted` and `acceptedAsIs` |
| q3 | Changes only to named outline sections, at least one, saying what to change. Introduction and conclusion are written again at each assembly; the title stays as approved. | `ApproveReport`, rule `changesAsked`; `JoinSections` empties both texts and `WriteFraming` writes them again; only `ProposeOutline` writes `title` |

## Ambiguities and decisions

- **"When every section is accepted", beside sections with notes left.** "After two rounds of fixes the section is accepted as it is" is the more specific, so `acceptedAsIs` counts as accepted (`WriteSections`).
- **"go through step 3 again", though step 3 says "first drafted".** The writer reworks the current text to the requested change rather than starting blank. The fix rounds count from 0 again.
- **Notes across passes.** A redone section's text and notes replace its earlier ones; other sections keep theirs.
- **"up to eight questions" gives no lower limit.** At least one is needed. A ninth question is refused, not dropped.
- **"sends it back with comments", "changes to named sections".** A send-back without comments, and a change request with no section, an unknown section or no change, are asked again. A change is written as one line, `<section id>: <what to change>`.
- **Loops through the requester have no bound.** The requester ends them by approving or cancelling. Declining a form counts as cancelling.
- **No notes left.** The appendix is left out.
- **A section's agent fails.** The run ends `childFailed`; a report with a section missing is never assembled.
- **An agent's output that breaks its check** goes back to that agent; the third such output ends in `failed`. The source sets no such bound.
- **The order of the sections** is the assistant's proposal, approved by the requester; it need not be the order of the questions.

## Outside resources

None: all material comes from the brief, and the report is the run's own output. There is no `fixtures/` folder.

## Departures

- What the tables could not express: whether a text really says its bullet points, suits its audience or answers a note. The tables check form (text present, no section heading of its own, notes listed, the revision changed); the reviewer agent judges the content.
- `Assemble`, one state in the analysis, is a composite of three, so that code joins the sections unchanged and the assistant writes only the introduction and conclusion.

## Findings left

- **Reviewer, minor: a requested change already in the text could end the run `childFailed`. Fixed** after the review: `DraftSection` no longer compares the text with the current one, so an unchanged text goes on to the reviewer. The Reviewer has not seen this fix.
- **Open, related: `ReviseSection` still requires a changed text.** A writer who leaves the text unchanged three times after the reviewer listed fixes ends the child `failed`, and the run `childFailed`. Kept because the source says "the writer revises".
- **Reviewer, minor: the paths do not cover the outline send-back, `acceptedAsIs` with the appendix, the change request, or `childFailed`. Left open:** this role writes no path files.
- **Contested: 16 `paths-needed` crossings that no path checks** (17 when reviewed). Same reason; the check does not count them as faults, and the Reviewer found the contest fair. The data-flow check proves the required reads on every route.

## Untested

- **Real agents.** Every run used scripted stand-ins; no real-agent path was run (the skill's step 5b). The quality of outlines, sections, reviews, introductions and conclusions is unknown.
- **No run at all:** the `childFailed` and `failed` ends.
- **No path kept in `paths/`:** outline send-backs, two fix rounds to `acceptedAsIs`, and successive change requests. The Reviewer reports running these in a scratch copy, before the `DraftSection` fix, all reaching `approved`.
- **An unchanged text after a change request:** a rule case covers it, no run does.
- Outside systems: none to test.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (TechnicalReport 21 pairs, 10 covering routes; WriteSection 14 pairs, 6 covering routes)
cases: ok (13 table leaves, 2493 cases, 15 from cases.json)
paths-needed: 16 crossings, 16 no path checks
dataflow: ok (49 required reads checked on every route)
smoke: 2 path(s) generated: smoke-TechnicalReport-approved, smoke-TechnicalReport-abandoned
  NEEDED      TechnicalReport: var subject (Brief → ProposeOutline, WriteSections, WriteFraming): no path checks it where it is used
  NEEDED      TechnicalReport: var audience (Brief → ProposeOutline, WriteSections, WriteFraming): no path checks it where it is used
  NEEDED      TechnicalReport: var questions (Brief → ProposeOutline): no path checks it where it is used
  NEEDED      TechnicalReport: var sections (ProposeOutline → ApproveOutline, WriteSections, JoinSections, ComposeReport, ApproveReport): no path checks it where it is used
  NEEDED      TechnicalReport: var title (ProposeOutline → ApproveOutline, WriteFraming, ComposeReport): no path checks it where it is used
  NEEDED      TechnicalReport: var outlineComments (ApproveOutline → ProposeOutline): no path checks it where it is used
  NEEDED      TechnicalReport: var changes (ApproveOutline, ApproveReport → WriteSections): no path checks it where it is used
  NEEDED      TechnicalReport: var introduction (JoinSections, WriteFraming → ComposeReport): no path checks it where it is used
  NEEDED      TechnicalReport: var conclusion (JoinSections, WriteFraming → ComposeReport): no path checks it where it is used
  NEEDED      TechnicalReport: file body.md (JoinSections → WriteFraming, ComposeReport): no path checks it where it is used
  NEEDED      TechnicalReport: file report.md (ComposeReport → ApproveReport): no path checks it where it is used
  NEEDED      TechnicalReport: parameter id of WriteSection (WriteSections → WriteSection/PublishSection): no path checks it where it is used
PASS       smoke-TechnicalReport-abandoned (abandoned)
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
  participant WriteSection as WriteSection
  participant WriteSection_agent as WriteSection agent
  TechnicalReport->>Person: Brief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (audience, outline, outlineComments, questions, subject, title)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, outline, sections, title
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+WriteSection: WriteSections spawns WriteSection (subject, audience, id, question, heading, points, currentText, requestedChange)
      WriteSection->>WriteSection_agent: DraftSection (section.md, audience, currentText, heading, points, question, requestedChange, subject)
      WriteSection_agent-->>WriteSection: section.md, DraftSection_rounds, fixRounds
      WriteSection->>WriteSection_agent: CheckSection (section.md, audience, heading, points, question, requestedChange, subject)
      WriteSection_agent-->>WriteSection: CheckSection_rounds, checkedText, notes
      WriteSection->>Shared: PublishSection writes sections/*.md
      WriteSection->>Shared: PublishSection writes notes/*.md
      WriteSection->>WriteSection_agent: ReviseSection (section.md, audience, checkedText, fixRounds, heading, notes, points, question, requestedChange, subject)
      WriteSection_agent-->>WriteSection: section.md, ReviseSection_rounds, fixRounds
      Note over WriteSection: again: DecideRound —roundsSpent→ PublishSection
      Note over WriteSection: again: ReviseSection —revised→ CheckSection
    WriteSection-->>-TechnicalReport: failed | accepted | acceptedAsIs (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteFraming (body.md, audience, subject, title)
  TechnicalReport_agent-->>TechnicalReport: WriteFraming_rounds, conclusion, introduction
  Shared-->>TechnicalReport: ComposeReport reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveOutline —sentBack→ ProposeOutline
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
```

## Review

Verdict: `accepted`.

- **design** processes/WriteSection/process.fsm.json, DraftSection: on a change request, `drafted` requires section.md to differ from currentText. If the requested change is already in the text, or the writer rightly finds nothing to change, three refusals end the child `failed` and the whole run `childFailed`. The source names no such end. Fix: Let an unchanged text go on to CheckSection, which already checks requestedChange, for example with a second event or by dropping the comparison with currentText. (minor)
- **design** The committed paths (smoke approved and abandoned) do not run the outline send-back, the fix rounds up to acceptedAsIs with the appendix, the change request on named sections, or childFailed. The Designer's contest of the 17 paths-needed lines is fair, because that role writes no path files. In a scratch copy the reviewer ran six outline send-backs, a section through two fix rounds to acceptedAsIs, and two successive change requests with untouched sections kept; all reached `approved`. The childFailed end was not run. Fix: Add paths for the change request, the acceptedAsIs appendix and childFailed when path files are written. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
