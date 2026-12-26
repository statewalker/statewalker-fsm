# Report

Verdict: verified

## Measures

- processes: 2
- states: 36
- rules: 49
- promptWords: 722
- paths: 15

## Paths

The agents' and people's steps have scripted stand-ins in the library, and the paths are scripted runs.

| Path | End | Result |
|---|---|---|
| paths/approved.json | approved | passed |
| paths/brief-refused.json | approved | passed |
| paths/cancelled-final.json | abandoned | passed |
| paths/cancelled-outline.json | abandoned | passed |
| paths/changes-repeated.json | approved | passed |
| paths/draft-fails-twice.json | approved | passed |
| paths/notes-after-last-round.json | approved | passed |
| paths/outline-revisions.json | approved | passed |
| paths/proposal-fails-twice.json | approved | passed |
| paths/report-work-fails.json | approved | passed |
| paths/requester-waits.json | approved | passed |
| paths/revision-fails.json | approved | passed |
| paths/rework-new-rounds.json | approved | passed |
| paths/section-work-fails.json | approved | passed |
| paths/title-change-refused.json | approved | passed |

## Questions

### q1-outline-limit (answered)

Question: The requester can send the outline back with comments, and the assistant revises it until it is approved. How many times may the requester send it back, and what happens once that number is reached?

Answer: No limit: it is revised until the requester approves or cancels

### q2-final-changes-limit (answered)

Question: At final approval, the requester can ask for changes to named sections. How many times may they do so, and what happens once that number is reached?

Answer: No limit: changes are made until the requester approves or cancels

### q3-notes-after-last-round (answered)

Question: A section gets at most two rounds of fixes and is then accepted with the reviewer's remaining notes. After the second round of fixes, does the reviewer check the section once more to say which notes remain?

Answer: Yes: the reviewer checks once more, and the notes from that check are kept (none if the reviewer accepts). This last check never leads to a third round of fixes.

### q4-rounds-on-rework (answered)

Question: When the requester asks for changes to a section at final approval, it goes through drafting and review again. Does it get two new rounds of fixes, or do the rounds it has already used still count?

Answer: Two new rounds of fixes

### q5-rework-draft (answered)

Question: When a section is reworked after the requester asks for changes, does the writer change the existing text as asked, or draft the section anew?

Answer: Change the existing text as the requester asked; the reviewer then checks it as usual

### q6-other-parts (answered)

Question: At final approval, changes can be asked for named sections only. What happens if the requester wants a change to the title, the introduction or the conclusion?

Answer: It cannot be asked for: only sections can be changed, so the requester approves or cancels

### q7-question-count (answered)

Question: The brief holds up to eight questions the report must answer. What happens if the requester gives more than eight, or none?

Answer: The brief is not accepted and the requester is asked to give it again with 1 to 8 questions, with no limit on the number of times; the report is not abandoned for this.

### q8-agent-failure (answered)

Question: What happens if the assistant, a writer or a reviewer fails to deliver its work (outline, section, review, introduction or conclusion)? Is it tried again, how many times, and what becomes of the report if it still fails?

Answer: Tried again up to 3 times; if it still fails, the process stops and waits for a person to step in

### q9-waiting-for-requester (answered)

Question: The process waits for the requester to give the brief, to answer on the outline and to answer on the report. How long does it wait, and what happens if no answer comes?

Answer: It waits with no time limit

### q10-after-person-steps-in (answered)

Question: You answered that work which still fails after 3 more tries stops the process to wait for a person to step in. No answer has been given yet on what happens next: what can that person do, and where does the process go on from?

Answer: The person removes the cause and has the failed work tried again (with up to 3 further retries); the process goes on from that step, keeping the approved outline and finished sections

## Assumptions

- A brief without a subject or without an audience is not accepted and is asked for again, with no limit on the number of times, just like a brief with no question or more than eight.
- An outline, proposed or revised, that lacks a title, does not have exactly one section per question, or has a section without a heading or without two or three bullet points counts as work the assistant failed to deliver, and is tried again like any other failure.
- The requester can send the outline back only with comments; without any, the outline is not sent back and the process keeps waiting for the requester's answer.
- An empty section text, or a review that neither accepts the section nor lists anything to fix, counts as work the writer or reviewer failed to deliver, and is tried again like any other failure.
- An empty introduction or conclusion counts as work the assistant failed to deliver, and is tried again like any other failure.
- The introduction and the conclusion are two pieces of work, done one after the other, introduction first, each with its own 3 retries.
- Each time the report is assembled again after changes to sections, the assistant writes the introduction and the conclusion anew from the sections as they now are; the title stays as approved.
- The appendix lists the remaining notes in outline order under the heading of their section; when no notes remain, the report has no appendix.
- The requester can ask for changes only by naming at least one section of the approved outline and saying, for each named section, what to change; otherwise the request is not taken and the process keeps waiting for the requester's answer.
- A call of the assistant, a writer or a reviewer that breaks off or returns nothing counts as work it failed to deliver, and uses up the same 3 retries as work that is delivered incomplete.
- When the requester declines to answer on the outline or on the assembled report, this counts as cancelling the report.
- Declining to give the brief, or declining to say that the cause of a failure is removed, is not an answer: the process asks again and keeps waiting.
- At final approval, the requester names each section by its number in the approved outline, at most once per request, with what to change beside it; a request that names a section twice is not taken and the process keeps waiting for the requester's answer.

## Untested

`proofResults.unshown` is empty: it lists no end, loop or owner answer that no path shows.

How far the proof got: `libraryStage` is `pathsPassed`; send-backs used: design 0, writing 1, phases none; joins made: 1.

Limits of what the paths show:

- q9-waiting-for-requester: elapsed time: paths/requester-waits.json shows only that the brief, outline and final waits stay open across replies that do not count, then go on when a real answer comes. A scripted run cannot let time pass, so it cannot show that a wait never expires after a long silence; that rests on the chart declaring no deadline on these asks.
- Real agents and real people did not take part in the path runs, so the quality of what the prompts produce is untested.
- The assumption that declining to answer on the outline or on the assembled report cancels the report: the chart declares it, but no path declines there (the cancelling paths answer `cancel`).
- The assumption that declining to say that the cause of a failure is removed makes the process ask again: no path declines that request.

## Failing checks

none
