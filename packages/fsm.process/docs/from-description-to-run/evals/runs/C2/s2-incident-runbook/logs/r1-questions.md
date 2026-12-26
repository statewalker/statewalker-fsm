┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: The assistant may rediagnose at most twice. What happens if the engineer still finds the diagnosis wrong after the second retry?
  recommended: Rediagnose is no longer offered: the engineer chooses between mitigate and false alarm.
- id: q2
  question: For SEV1, what happens when the incident commander says the service is not back, and is there a limit on how often?
  recommended: It goes back to the engineer to mitigate again, with what the commander says is still wrong; no limit, it ends when the commander confirms.
- id: q3
  question: If a paged engineer declines the page before the 15 minutes are over, does the runbook move on at once or wait out the deadline?
  recommended: Move on at once, as if not acknowledged: from the on-call engineer to the backup, from the backup to escalated.
- id: q4
  question: What happens if the engineer who acknowledged later declines to choose between mitigate, false alarm and rediagnose?
  recommended: The incident ends as escalated to the engineering manager.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
