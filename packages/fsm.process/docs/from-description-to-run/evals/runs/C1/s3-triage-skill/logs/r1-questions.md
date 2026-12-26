┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: After triage notes are posted and the item is set to needs-info, should the run end, or stay open until the reporter replies (and if so, for how long)?
  recommended: End the run at needs-info. The reporter's reply puts the item in the 'needs-info with reporter activity' bucket, and a new run picks it up from the prior triage notes.
- id: q2
  question: After verification and grilling, must the maintainer choose the final outcome before anything is posted, or does the direction given at the recommendation step suffice?
  recommended: The maintainer chooses the final category and state after verification and grilling, before any comment, label or close.
- id: q3
  question: When verification fails (the claim does not hold) or finds insufficient detail, where does the item go?
  recommended: Both skip grilling and go to the maintainer's outcome choice with the verification report. needs-info is recommended for insufficient detail; neither sets an outcome automatically.
- id: q4
  question: Is there a limit on the number of grilling rounds?
  recommended: No fixed limit. Grilling ends when the agent has no open question left or the maintainer stops it; what was established is kept.
- id: q5
  question: On a quick override ('move #42 to ready-for-agent'), should the process wait for the maintainer's yes, or only announce the changes and act?
  recommended: Wait for a yes on one form that shows the role changes, comment and close, and for ready-for-agent also asks whether to write an agent brief. Declining changes nothing.
- id: q6
  question: Which state transitions count as unusual, so that they are flagged and confirmed first?
  recommended: Unusual: leaving needs-info without a reporter reply, and any move out of ready-for-agent, ready-for-human or wontfix. Usual: from unlabeled or needs-triage to any state, from needs-info after a reply, and keeping the same state.
- id: q7
  question: After one item picked from the attention list is triaged, should the run return to the list for another pick?
  recommended: No. One run triages one item; the maintainer starts a new run for the next.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
