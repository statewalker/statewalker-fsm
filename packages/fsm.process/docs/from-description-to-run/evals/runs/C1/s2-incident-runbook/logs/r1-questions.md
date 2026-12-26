┌─ root/Ask/1/answers
▌ Answer the open questions below, as the process's owner. A question you leave out keeps its recommended answer.

- id: q1
  question: The engineer may ask for a new diagnosis at most twice. What happens if they still find the diagnosis wrong after the second retry?
  recommended: Rediagnose is no longer available: the engineer must choose mitigate or false alarm. (Two retries means at most three diagnoses in all.)
- id: q2
  question: After the mitigation, what happens if the service is not back (the incident commander does not confirm for SEV1, or the engineer cannot confirm for SEV2 and SEV3)?
  recommended: The incident goes back to the engineer to mitigate again and record what they did, with no limit on rounds, until the service is confirmed back.
- id: q3
  question: If a paged engineer explicitly declines instead of staying silent, does the runbook move on at once or wait out the 15 minutes?
  recommended: It moves on at once: a decline by the on-call engineer pages the backup, a decline by the backup escalates to the engineering manager.
- id: q4
  question: Once an engineer has acknowledged, is there a deadline for the decision, the mitigation record or the commander's confirmation, and what happens if that person declines to answer?
  recommended: No deadline: the runbook waits, and a decline asks the same person again. Escalation applies only to pages nobody acknowledged.
answers*: []
Reason (when declining): []
[▶ Submit]   [ Decline ]
open 
└─
