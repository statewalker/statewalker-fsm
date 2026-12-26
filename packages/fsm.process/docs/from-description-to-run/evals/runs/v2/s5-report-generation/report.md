# Report: Writing a technical report

Verdict: verified

## Measures

- processes: 2
- states: 28
- rules: 32
- promptWords: 463
- paths: 13

## Paths

| Path | End | Result |
|---|---|---|
| assembly-retried-twice | approved | passed |
| brief-refused-twice | approved | passed |
| happy | approved | passed |
| outline-cancelled | abandoned | passed |
| outline-retried-four-times | approved | passed |
| outline-sent-back-four-times | approved | passed |
| report-changed-four-times | approved | passed |
| section-cancelled | cancelled | passed |
| section-happy | accepted | passed |
| section-reviewer-retried-twice | accepted | passed |
| section-with-notes | acceptedWithNotes | passed |
| section-writer-retried-twice | accepted | passed |
| sections-retried | approved | passed |

## Questions

### q1

- Question: The outline is revised until you, the requester, approve it. How many times may the requester send it back, and what happens once that number is reached?
- Status: answered
- Answer: No limit

### q2

- Question: At the final approval, the requester can ask for changes to named sections after each assembly. How many times may they do so, and what happens once that number is reached?
- Status: answered
- Answer: No limit

### q3

- Question: The brief holds the subject, the audience and up to eight questions. What happens if it has more than eight questions, no questions, or lacks the subject or the audience?
- Status: answered
- Answer: The brief is refused with the reason and the requester gives it again until it is complete, with 1 to 8 questions

### q4

- Question: A section is accepted as it is after two rounds of fixes, with the reviewer's remaining notes kept. After the second round of fixes, does the reviewer check the section once more to say which notes remain, or are the notes from the last check kept unchanged?
- Status: answered
- Answer: The reviewer checks once more; only the notes that still apply are kept, and no further fixes follow

### q5

- Question: When you ask for changes to a named section at the final approval, does the writer revise the existing text from your requested changes or draft it anew, and does the reviewer also check it against those changes?
- Status: answered
- Answer: The writer revises the existing text; the reviewer also checks it against the requested changes

### q6

- Question: Does a section redone after the final approval get two new rounds of reviewer fixes, or only the rounds it had left?
- Status: answered
- Answer: Two new rounds

### q7

- Question: At the final approval, only changes to named sections are allowed. What happens if the requester wants to change the title, the introduction, the conclusion or the list of sections?
- Status: answered
- Answer: Not possible: only named sections can be changed; the requester approves or cancels for anything else

### q8

- Question: What happens if the assistant, a writer or a reviewer fails to deliver its work: is it tried again, how many times, and what becomes of the report if it still fails?
- Status: answered
- Answer: Tried up to 3 times; if it still fails, the requester decides whether to try again or cancel

### q9

- Question: If the requester never answers at the outline or at the final approval, does the report wait without limit, or does it end after some time, and how?
- Status: answered
- Answer: It waits without limit until the requester answers or cancels

### q10

- Question: No answer has been given to this yet. You chose that when a piece of work by the assistant, a writer or a reviewer has failed 3 times, you decide whether to try again or cancel. If you choose to try again, how many attempts does the work get, how many times may you choose to try again for it, and what happens once that number is reached?
- Status: answered
- Answer: 3 new attempts each time, with no limit on how often you may choose to try again

### q11

- Question: No answer has been given to this yet. If you never answer when asked whether to try failed work again or cancel, does the report wait without limit, or does it end after some time?
- Status: answered
- Answer: It waits without limit until you answer

## Assumptions

- If the requester never gives the brief, or never gives a refused brief again, the report waits without limit, as it does at the outline and at the final approval.
- When the requester cancels after the work on one section has failed, the whole report ends abandoned, not only that section.
- The brief is checked by a fixed rule, not by a person or an AI agent: only the presence of the subject and the audience and the number of questions are checked, not their quality.
- The brief may be refused any number of times: the owner's answer to q3 has it given again until it is complete, so the default loop limit is not applied.
- An outline without a title, without exactly one section per question, or with a section lacking a heading or two or three bullet points counts as a failed attempt by the assistant; a fixed rule checks this before the requester sees the outline.
- The first proposal and each revision asked for by the requester are separate pieces of work, each with its own 3 attempts.
- While the requester decides about one section whose work failed, the other sections go on; when the requester cancels, the sections still being written are stopped.
- The draft, each revision and each check of a section are separate pieces of work, each with its own 3 attempts.
- A check that neither accepts the section nor lists anything to fix counts as a failed attempt by the reviewer.
- Revising a section from the changes requested at the final approval does not count as one of its two rounds of fixes.
- The phase ends acceptedWithNotes when at least one section of the report, redone or not, has remaining notes, and accepted when none has.
- The introduction and the conclusion are one piece of work, with 3 attempts together; an attempt that delivers only one of them counts as failed.
- Each time the report is assembled again, the assistant writes the introduction and the conclusion anew, so that they match the redone sections.
- When no section has remaining notes, the report has no appendix.
- A request for changes that names no section, asks for a change in anything other than a section of the outline, or does not say what to change in a named section is refused as a whole by a fixed rule, with the reasons; the requester then asks again, approves or cancels.
- A request for changes may be refused any number of times: the owner set no limit on asking for changes (q2) and the report waits without limit for the requester (q9), so the default loop limit is not applied.
- Declining the form at the outline, at the final approval, or when asked whether to try failed work again counts as cancelling the report.
- Declining the brief's form counts as giving an empty brief: it is refused with the reasons and asked for again, since the text lets the requester cancel only at the outline and at the final approval.
- Sending the outline back without any comment is not accepted: the requester is asked again and told to say what to change.
- At the final approval the requester asks for changes in one text, one line per section: the section's number or heading, a colon, what to change; several lines for one section are taken together, and a section whose heading holds a colon is named by its number.
- A check that both accepts the section and lists something to fix counts as a failed attempt by the reviewer.
- The library has two states the design does not name, both needed only by the engine and deciding nothing new: KeepSection in WriteSection, which keeps an accepted section's text and notes where the report can read them, and Abandoned in TechnicalReport, which gives every cancellation the one end abandoned.
- The design's phase Sections is not a group of its own in the library: its two states, WriteSections and CollectNotes, share no data of their own, so they stand directly in TechnicalReport, with the same events and order.

## Untested

Named by `proofResults.unshown` (no path shows them):

- q9: Waiting without limit at the outline and the final approval is the absence of any deadline. A scripted run answers every form, so no path can show it; the chart declares no timeout on these forms.
- q11: Waiting without limit for the try-again-or-cancel decision is the absence of any deadline. A scripted run answers every form, so no path can show it; the chart declares no timeout on these forms.

What kept these unproven: the library reached the stage `pathsPassed`; send-backs used: design 0, writing 0, phases {}; joins made: 1. The reason in each line above is that a scripted run answers every form, so more send-backs or joins are not what is missing.

No path cancels at the final approval, although the source names it as a way to end `abandoned`. The end `abandoned` is shown only by `outline-cancelled`.

The check log `logs/check/summary.txt` also lists these state-and-event pairs that no path's trace takes (each is on a covering route):

- TechnicalReport, 9 of 35: Outline/CheckOutline:malformed, Outline/ReviewOutline:reask, Outline/DecideAfterFailure:cancelled, Outline/DecideAfterFailure:reask, WriteSections:cancelled, FinalApproval/ReviewReport:cancelled, FinalApproval/ReviewReport:reask, Assemble/DecideAfterAssistantFailure:cancelled, Assemble/DecideAfterAssistantFailure:reask
- WriteSection, 3 of 19: DecideAfterWriterFailure:cancelled, DecideAfterWriterFailure:reask, DecideAfterReviewerFailure:reask

The same log says `MAPPING.md: missing or empty`, lists the states and events it lacks, and says its Goals does not name the ends `approved` and `abandoned`. The log predates this report's `mapping.md`, and that check was not run again here. It is not among `proofResults.failures`.

## Failing checks

none

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant WriteSection as WriteSection
  participant WriteSection_agent as WriteSection agent
  Note over TechnicalReport: Brief
  TechnicalReport->>Person: GiveBrief: asks brief
  Person-->>TechnicalReport: answers brief
  Note over TechnicalReport: again: CheckBrief —refused→ GiveBrief
  Note over TechnicalReport: Outline
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (audience, comments, outlineFailureReason, questions, sections, subject, title)
  TechnicalReport_agent-->>TechnicalReport: outlineProblem, proposedOutline
  TechnicalReport->>Person: ReviewOutline: asks reviewOutline
  Person-->>TechnicalReport: answers reviewOutline
  TechnicalReport->>Person: DecideAfterFailure: asks decideOutline
  Person-->>TechnicalReport: answers decideOutline
  Note over TechnicalReport: again: CheckOutline —malformed→ CountFailure
  Note over TechnicalReport: again: CountFailure —tryAgain→ ProposeOutline
  Note over TechnicalReport: again: ReviewOutline —sentBack→ ProposeOutline
  Note over TechnicalReport: again: DecideAfterFailure —retryChosen→ ProposeOutline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.sections.filter(s, !has(vars.requestedChanges) || vars.requestedChanges.exists(r, r.place == s.place))
    TechnicalReport->>+WriteSection: WriteSections spawns WriteSection (place, heading, points, audience, requestedChange, sectionText)
      WriteSection->>WriteSection_agent: WriteText (audience, failureReason, heading, points, requestedChange, reviewNotes, sectionText)
      WriteSection_agent-->>WriteSection: draft, failureReason, fixes, sectionText, writerProblem
      WriteSection->>WriteSection_agent: ReviewText (audience, failureReason, heading, points, requestedChange, sectionText)
      WriteSection_agent-->>WriteSection: failureReason, fixes, reviewNotes, reviewerProblem
      WriteSection->>Shared: KeepSection writes sections/*.md
      WriteSection->>Shared: KeepSection writes notes/*.md
      WriteSection->>Person: DecideAfterWriterFailure: asks decideWriter
      Person-->>WriteSection: answers decideWriter
      WriteSection->>Person: DecideAfterReviewerFailure: asks decideReviewer
      Person-->>WriteSection: answers decideReviewer
      Note over WriteSection: again: CountWriterFailure —tryAgain→ WriteText
      Note over WriteSection: again: CheckRounds —fixesDue→ WriteText
      Note over WriteSection: again: CheckRounds —roundsUsedUp→ KeepSection
      Note over WriteSection: again: CountReviewerFailure —tryAgain→ ReviewText
      Note over WriteSection: again: DecideAfterWriterFailure —retryChosen→ WriteText
      Note over WriteSection: again: DecideAfterReviewerFailure —retryChosen→ ReviewText
    WriteSection-->>-TechnicalReport: cancelled | accepted | acceptedWithNotes (WriteSections joins)
  end
  Shared-->>TechnicalReport: CollectNotes reads notes/*.md
  Shared-->>TechnicalReport: CollectNotes reads sections/*.md
  Note over TechnicalReport: Assemble
  TechnicalReport->>TechnicalReport_agent: WriteIntroductionAndConclusion (section-texts.md, assemblyFailureReason, sections, title)
  TechnicalReport_agent-->>TechnicalReport: assemblyFailureReason, assemblyProblem, assistantFailures, conclusion, introduction
  TechnicalReport->>Person: DecideAfterAssistantFailure: asks decideAssembly
  Person-->>TechnicalReport: answers decideAssembly
  Note over TechnicalReport: again: CountAssistantFailure —tryAgain→ WriteIntroductionAndConclusion
  Note over TechnicalReport: again: DecideAfterAssistantFailure —retryChosen→ WriteIntroductionAndConclusion
  Note over TechnicalReport: FinalApproval
  TechnicalReport->>Person: ReviewReport: asks reviewReport
  Person-->>TechnicalReport: answers reviewReport
  Note over TechnicalReport: again: CheckRequestedChanges —refused→ ReviewReport
  Note over TechnicalReport: again: WriteSections —cancelled→ Abandoned
  Note over TechnicalReport: again: CollectNotes —notesLeft→ Assemble
  Note over TechnicalReport: again: Assemble —cancelled→ Abandoned
  Note over TechnicalReport: again: FinalApproval —sectionsNamed→ WriteSections
  Note over TechnicalReport: again: FinalApproval —cancelled→ Abandoned
```
