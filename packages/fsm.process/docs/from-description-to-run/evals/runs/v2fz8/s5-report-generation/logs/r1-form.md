┌─ root/AnswerQuestions/1/answerQuestions
▌ The process leaves these points open. For each question state the fact, pick one of its options, write "accept" to take the suggested assumption, or write "decline". A declined question keeps its suggested default, recorded as an assumption.

q1-outline-limit: The requester can send the outline back with comments, and the assistant revises it until it is approved. How many times may the requester send it back, and what happens once that number is reached?
  Options: 3 times; after that the requester can only approve the outline or cancel | 3 times; after that the report is abandoned | 3 times; after that the latest outline is taken as approved | No limit: it is revised until the requester approves or cancels
  Suggested: 3 times; after that the requester can only approve the outline or cancel

q2-final-changes-limit: At final approval, the requester can ask for changes to named sections. How many times may they do so, and what happens once that number is reached?
  Options: 3 times; after that the requester can only approve the report or cancel | 3 times; after that the report is taken as approved | 3 times; after that the report is abandoned | No limit: changes are made until the requester approves or cancels
  Suggested: 3 times; after that the requester can only approve the report or cancel

q3-notes-after-last-round: A section gets at most two rounds of fixes and is then accepted with the reviewer's remaining notes. After the second round of fixes, does the reviewer check the section once more to say which notes remain?
  Options: Yes: the reviewer checks once more, and the notes from that check are kept (none if the reviewer accepts) | No: the notes from the check before the second round of fixes are kept
  Suggested: Yes: the reviewer checks once more, and the notes from that check are kept (none if the reviewer accepts)

q4-rounds-on-rework: When the requester asks for changes to a section at final approval, it goes through drafting and review again. Does it get two new rounds of fixes, or do the rounds it has already used still count?
  Options: Two new rounds of fixes | Rounds already used still count: only unused rounds are left
  Suggested: Two new rounds of fixes

q5-rework-draft: When a section is reworked after the requester asks for changes, does the writer change the existing text as asked, or draft the section anew?
  Options: Change the existing text as the requester asked; the reviewer then checks it as usual | Draft the section anew, taking the requested changes into account
  Suggested: Change the existing text as the requester asked; the reviewer then checks it as usual

q6-other-parts: At final approval, changes can be asked for named sections only. What happens if the requester wants a change to the title, the introduction or the conclusion?
  Options: It cannot be asked for: only sections can be changed, so the requester approves or cancels | The assistant may be asked to rewrite the introduction or conclusion, but the title stays as approved | The requester may ask for changes to the title, introduction or conclusion, and the assistant makes them before the report is assembled again
  Suggested: It cannot be asked for: only sections can be changed, so the requester approves or cancels

q7-question-count: The brief holds up to eight questions the report must answer. What happens if the requester gives more than eight, or none?
  Options: The brief is not accepted and the requester is asked to give it again with 1 to 8 questions, at most 3 times, then the report is abandoned | With more than eight, only the first eight are used; with none, the report is abandoned | The report is abandoned in both cases
  Suggested: The brief is not accepted and the requester is asked to give it again with 1 to 8 questions, at most 3 times, then the report is abandoned

q8-agent-failure: What happens if the assistant, a writer or a reviewer fails to deliver its work (outline, section, review, introduction or conclusion)? Is it tried again, how many times, and what becomes of the report if it still fails?
  Options: Tried again up to 3 times; if it still fails, the report ends abandoned, with the reason recorded | Tried again up to 3 times; if it still fails, the process stops and waits for a person to step in | Not tried again: the report ends abandoned, with the reason recorded
  Suggested: Tried again up to 3 times; if it still fails, the report ends abandoned, with the reason recorded

q9-waiting-for-requester: The process waits for the requester to give the brief, to answer on the outline and to answer on the report. How long does it wait, and what happens if no answer comes?
  Options: It waits with no time limit | It waits for a set time (say how long), then the report is abandoned | It waits for a set time (say how long), reminds the requester, and keeps waiting
  Suggested: It waits with no time limit
answers: [q1-outline-limit: 
q2-final-changes-limit: 
q3-notes-after-last-round: 
q4-rounds-on-rework: 
q5-rework-draft: 
q6-other-parts: 
q7-question-count: 
q8-agent-failure: 
q9-waiting-for-requester: ]
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
