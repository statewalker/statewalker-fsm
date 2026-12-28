This process exists so that every monitoring alert quickly gets one accountable human, a usable explanation, and a recorded ending. Restoring service comes first; understanding the root cause fully comes later. The assistant reads and writes; people decide and touch production.

**Who takes part.** Monitoring opens the incident. The on-call engineer is paged first and the backup second, both taken from the current rota. Whoever acknowledges becomes the owner and keeps the incident to the end. The assistant writes the diagnosis and drafts the postmortem; it never chooses the outcome or applies a fix. The incident commander appears only for SEV1, as a second pair of eyes on recovery, and is not the engineer who did the fix. The engineering manager receives what the on-call pair could not take.

**What it handles.** One incident record per problem, holding the alert, the page and acknowledgement times, `diagnosis.md`, the decision, the mitigation notes, the confirmation and, where due, `postmortem.md`. The incident moves through: paging, diagnosing, awaiting decision, mitigating, awaiting confirmation (SEV1), postmortem (SEV1 and SEV2), then resolved, false alarm or escalated. Repeat alerts for the same problem join the open incident and do not page anyone again.

**Paging.** It needs an alert and the rota. The on-call engineer has 15 minutes from the page, then the backup has a fresh 15 from theirs. Acknowledging means "I am taking this", not merely "I saw it". Until someone has acknowledged, either of them may still take it, and the first to do so owns it. If both windows pass, the manager gets the alert and the paging history, and the incident ends here as escalated. The manager handles it outside the runbook.

**Diagnosis.** It starts on acknowledgement. The assistant gives the probable cause with the evidence for it, the affected services and one severity: SEV1 for a critical service down or most users affected, SEV2 for serious degradation, SEV3 for minor impact. When evidence is thin it says so rather than inventing certainty. If torn between two severities, it takes the higher.

**Decision.** The owner reads the diagnosis and picks one of three answers. Mitigate moves to the fix. False alarm closes the incident at once with a short reason, whatever the severity, without commander or postmortem. Rediagnose requires a reason, which goes to the assistant along with the previous version; without a reason the assistant has nothing to work with, so it is asked for. Two rediagnoses mean three diagnoses at most. After the third, only mitigate and false alarm remain, and an owner who still disagrees mitigates on their own understanding and writes down the real cause. If only the severity is wrong, the owner corrects it when deciding, without spending a rediagnosis. The human's severity then governs everything downstream.

**Mitigation.** The owner fixes the service by any safe means: rollback, restart, failover. They record what was done, when, and what they saw afterwards. The record comes after the action, but before confirmation. For SEV2 and SEV3 the owner states that the service is back. For SEV1 the commander checks the service and the notes and says yes or no. A no sends the incident back to mitigation with what is still broken; the engineer tries again and adds to the notes. There is no limit on these rounds, because an outage cannot be closed by running out of attempts.

**Postmortem.** For SEV1 and SEV2, after confirmation, the assistant drafts from the alert, the last diagnosis and the mitigation notes: impact, timeline, cause, what was done, follow-up actions. It is blameless, and gaps are marked as gaps. The owner reads it and corrects facts. The draft is the runbook's product; the review meeting and the follow-up work happen elsewhere. Service recovery is timed at the confirmation, not when the postmortem is finished.

**Silence.** Silence never counts as consent. An owner who acknowledged and then gives no decision is reminded after 15 minutes; after another 15 the incident goes to the engineering manager as escalated. A silent commander is paged again after 15 minutes, and after another 15 the engineering manager gives the confirmation instead. The incident stays open meanwhile. A slow postmortem check only earns reminders, since service is already back.

**Refusal and mistakes.** An engineer who cannot take the page says so, and the next person is paged immediately. An owner who cannot fix it may bring in help while keeping ownership, or hand it to the manager, which ends it as escalated. A closed incident is not reopened: if the problem returns, or a false alarm proves real, a new incident starts from paging and refers to the old one. Mistakes in the notes are corrected by adding to them, not by erasing.

**Ending.** Resolved means service confirmed and, for SEV1 and SEV2, a postmortem written. False alarm means the owner judged that nothing needed fixing. Escalated means the manager now holds it. Every incident ends in exactly one of these, with its record kept.

## What the text leaves open

1. The backup gets a fresh 15 minutes counted from their own page, so an unacknowledged incident reaches the engineering manager 30 minutes after the first page.
2. If the on-call engineer acknowledges late, after the backup has been paged but before the backup has acknowledged, that acknowledgement still counts and the on-call engineer owns the incident.
3. An engineer who declines the page does not use up the 15 minutes: the next person in line is paged immediately.
4. The assistant starts the diagnosis only after someone has acknowledged, so an incident escalated for lack of acknowledgement has no diagnosis.md.
5. "At most twice" means two rediagnoses after the first diagnosis, so three diagnoses in total, after which the engineer can choose only mitigate or false alarm.
6. If only the severity is wrong, the engineer corrects it when deciding, without using a rediagnosis, and the corrected severity determines the confirmation and the postmortem.
7. A rediagnose request without a reason is not started and does not count towards the two; the engineer is asked for the reason first.
8. An engineer who acknowledged but makes no decision is reminded 15 minutes after the diagnosis arrives, and after another 15 minutes the incident goes to the engineering manager and ends as escalated.
9. A false alarm needs a short written reason from the engineer but no incident commander confirmation and no postmortem, even if the diagnosis said SEV1.
10. The incident commander on a SEV1 must be someone other than the engineer who carried out the mitigation.
11. If the incident commander says the service is not back, the incident returns to mitigation with what is still broken, and there is no limit on the number of rounds.
12. If the incident commander stays silent they are paged again after 15 minutes, and after another 15 minutes the engineering manager gives the SEV1 confirmation instead; the incident never resolves by timeout.
13. An engineer who cannot fix the problem after choosing mitigate can hand it to the engineering manager, and the incident then ends as escalated.
14. A SEV1 or SEV2 incident is closed as resolved only after the engineer who owned it has checked the drafted postmortem for factual errors, although recovery time is recorded at the confirmation.
15. Further alerts for the same problem while an incident is open are attached to that incident and do not page anyone again.
16. A closed incident is never reopened: if the problem returns or a false alarm proves real, a new incident starts from paging, with a reference to the old one and a fresh allowance of two rediagnoses.
