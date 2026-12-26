┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: The source only says to iterate until the user approves the breakdown. What happens when the user drops it instead of approving or asking for changes?
  recommended: The run ends `cancelled`: nothing is published and the last breakdown is kept. The number of redraft rounds has no limit; the user ends the loop.
- id: q2
  question: What happens when the reference the user passed cannot be read, or when neither a conversation nor a reference is given?
  recommended: The run ends `sourceUnavailable`, naming the reason, with nothing drafted or published. An unreadable reference ends the run even when a conversation was given too.
- id: q3
  question: What happens when publishing stops partway, with some tickets already published?
  recommended: The run ends `failed`. Tickets already published stay, and the publication record lists them; none is closed or deleted.
- id: q4
  question: The publishing step says "Work the frontier: any ticket whose blockers are all done". Does this process also implement the tickets, or does it end once they are published?
  recommended: It ends once the tickets are published. Working the frontier is for whoever picks the tickets up, outside this run.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
