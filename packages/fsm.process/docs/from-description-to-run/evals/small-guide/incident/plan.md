# Incident runbook (on-call)

An alert is taken on by an engineer, diagnosed and mitigated until the service is confirmed back, or it ends as a false alarm or with the engineering manager.

## Who takes part

- **monitoring** (Monitoring): Raises the alert.
- **oncall** (On-call engineer): Is paged first and acknowledges within 15 minutes.
- **backup** (Backup engineer): Is paged if the on-call engineer does not acknowledge in time.
- **engineer** (Engineer who acknowledged): The on-call or the backup engineer, whichever of them acknowledged: decides on the diagnosis, mitigates, records what was done, confirms SEV2 and SEV3.
- **assistant** (Assistant (AI agent)): Writes diagnosis.md and drafts postmortem.md.
- **commander** (Incident commander): Confirms for SEV1 that the service is back.
- **manager** (Engineering manager): Takes over an escalated incident.

## Storyline Paging: An engineer has taken on the incident, or the engineering manager has it.

1. **PageOncall**: The on-call engineer has acknowledged, or their 15 minutes are over. Begins once alert. Asks oncall: "Monitoring has raised this alert. Please acknowledge within 15 minutes that you take it, or say at once if you can not.". Lasts until (ackOncall or oncallCannot or 15m after alert). Limit 10m after asking, then 1 reminder(s), then the lead. If oncallCannot: PageBackup. If 15m after alert: PageBackup.
2. **PageBackup**: The backup engineer has acknowledged, or their 15 minutes are over. Asks backup: "The on-call engineer has not taken this alert. Please acknowledge within 15 minutes that you take it, or say at once if you can not.". Lasts until (ackBackup or lateAck or backupCannot or 15m after oncallCannot or 30m after alert). Limit 10m after asking, then 1 reminder(s), then the lead. If backupCannot: Escalate. If 15m after oncallCannot: Escalate. If 30m after alert: Escalate.
3. **Escalate**: The engineering manager knows that nobody has taken the incident. Tells manager: The incident is escalated to you: the alert, that neither the on-call nor the backup engineer has taken it, when each was paged, and that the runbook stops here and nobody is working on it.. Tells oncall, backup: The incident was not acknowledged and is now with the engineering manager; anything further goes through them..

## Storyline Handling: The service is confirmed back, or the alert was a false alarm.

1. **Diagnose**: There is a diagnosis with a severity, or it is known that there is none. Begins once (ackOncall or lateAck or ackBackup). Asks assistant: "Please read the alert and write diagnosis.md: the probable cause, the affected services and a severity from SEV1 to SEV3. If you can not, say so and why.". Lasts until (diagnosis and severity or noDiagnosis). Limit 10m after asking, then 1 reminder(s), then the lead. If noDiagnosis: DecideAlone. If diagnosis and severity: Decide.
2. **Decide**: The engineer has decided on the first diagnosis. Asks engineer: "Please read the diagnosis and choose: mitigate (you fix it now), false alarm (we close the incident), or rediagnose (the diagnosis is wrong; please say why).". Lasts until (mitigates or falseAlarm or wrongFirst). Limit 10m after asking, then 1 reminder(s), then the lead. If mitigates: Mitigate.
3. **DiagnoseSecond**: There is a second diagnosis, or it is known that there is none. Asks assistant: "The engineer finds the diagnosis wrong, for the reason given. Please write diagnosis.md anew, with cause, affected services and severity. If you can not, say so and why.". Lasts until (diagnosisSecond or noDiagnosis). Limit 10m after asking, then 1 reminder(s), then the lead. If noDiagnosis: DecideAlone.
4. **DecideSecond**: The engineer has decided on the second diagnosis. Asks engineer: "Please read the new diagnosis and choose: mitigate, false alarm, or rediagnose for the last time (please say why).". Lasts until (mitigates or falseAlarm or wrongSecond). Limit 10m after asking, then 1 reminder(s), then the lead. If mitigates: Mitigate.
5. **DiagnoseThird**: There is a third and last diagnosis, or it is known that there is none. Asks assistant: "The engineer finds the second diagnosis wrong too, for the reason given. Please write diagnosis.md once more, for the last time, with cause, affected services and severity. If you can not, say so and why.". Lasts until (diagnosisThird or noDiagnosis). Limit 10m after asking, then 1 reminder(s), then the lead. If noDiagnosis: DecideAlone.
6. **DecideLast**: The engineer has chosen between mitigate and false alarm. Asks engineer: "This is the last diagnosis; both rediagnoses are used up. Whether or not you find it right, please choose: mitigate, or false alarm? If the severity is wrong, please correct it.". Lasts until (mitigates or falseAlarm). Limit 10m after asking, then 1 reminder(s), then the lead. If mitigates: Mitigate.
7. **DecideAlone**: The engineer has decided without a diagnosis, and the severity is set. Asks engineer: "The assistant could not produce a diagnosis, so please work from the alert. Do you mitigate, or is it a false alarm? If you mitigate, please also set the severity yourself: SEV1, SEV2 or SEV3, even if an earlier diagnosis named one.". Lasts until (mitigates and severity and severitySet or falseAlarm). Limit 10m after asking, then 1 reminder(s), then the lead. If mitigates and severity and severitySet: Mitigate.
8. **Mitigate**: The engineer has mitigated and recorded what they did. Asks engineer: "Please mitigate the incident now and write down what you did.". Lasts until mitigation. Limit 1h after asking, then 2 reminder(s), then the lead. At most 5 round(s), then the lead. If (severity is "SEV2" or severity is "SEV3"): ConfirmEngineer.
9. **ConfirmCommander**: For SEV1, the incident commander has said whether the service is back. Asks commander: "This is a SEV1 incident; the engineer has mitigated it and recorded what they did. Please check: is the service back, or not?". Lasts until (commanderSays or engineerSays is "notBack" or severity is "SEV2" or severity is "SEV3"). Limit 15m after asking, then 1 reminder(s), then the lead. At most 6 round(s), then the lead. If (commanderSays is "notBack" or engineerSays is "notBack"): Mitigate. If (severity is "SEV2" or severity is "SEV3"): ConfirmEngineer.
10. **ConfirmEngineer**: For SEV2 and SEV3, the engineer has said whether the service is back; a SEV1 is passed on to the commander, or is over once the commander has confirmed. Asks engineer: "Is the service back after what you did, or not?". Lasts until (engineerSays or severity is "SEV1"). Limit 15m after asking, then 1 reminder(s), then the lead. If engineerSays is "notBack" and not severity is "SEV1" and commanderSays is "back": Mitigate. If severity is "SEV1" and not commanderSays is "back": ConfirmCommander.

## Storyline Postmortem: For SEV1 and SEV2 there is a draft postmortem, or it is known to be missing.

1. **Draft**: The postmortem is drafted, or it is known that it must be written by hand. Begins once Handling is over and (severity is "SEV1" or severity is "SEV2") and (commanderSays is "back" or engineerSays is "back"). Asks assistant: "The service is back. Please draft postmortem.md from the alert, the diagnosis (if there was one) and the mitigation notes. If you can not, say so and why.". Lasts until (postmortem or noPostmortem). Limit 1h after asking, then 1 reminder(s), then the lead. If noPostmortem: Missing.
2. **Missing**: Those concerned know that the incident is resolved and the postmortem has to be written by hand. Tells engineer, commander, manager: The service is confirmed back and the incident is resolved, but the assistant could not draft postmortem.md, and why. The postmortem is missing and somebody has to write it by hand, from the alert, the diagnosis (if there was one) and the mitigation notes..

## What can be settled

- **alert** (text): Monitoring has raised an alert. Said by monitoring. Told to nobody: the on-call engineer is paged with it at once.
- **ackOncall** (yes): The on-call engineer has acknowledged the page in time. Said by oncall. Told to nobody: nobody else has been paged yet. Excludes ackBackup, oncallCannot. Leads to Paging: over.
- **oncallCannot** (yes): The on-call engineer says that they can not take the incident. Said by oncall. Told to nobody: the backup engineer is paged at once.
- **lateAck** (yes): The on-call engineer acknowledges late, while the backup engineer has been paged but has not acknowledged, and before the backup's 15 minutes are over. Said by oncall. Told to backup. Excludes ackBackup. Leads to Paging: over.
- **ackBackup** (yes): The backup engineer has acknowledged the page within their 15 minutes. Said by backup. Told to oncall. Excludes ackOncall, lateAck, backupCannot. Leads to Paging: over.
- **backupCannot** (yes): The backup engineer says that they can not take the incident. Said by backup. Told to nobody: the engineering manager is told at once by the escalation.
- **diagnosis** (text): The first diagnosis.md is written: probable cause and affected services. Said by assistant. Told to engineer.
- **severity** (SEV1 / SEV2 / SEV3, may be said again): The severity of the incident. Said by assistant, engineer. Told to engineer, assistant.
- **noDiagnosis** (text): The assistant can not produce a diagnosis. Said by assistant. Told to engineer.
- **wrongFirst** (text): The first diagnosis is wrong, and why; the engineer wants a rediagnosis. Said by engineer. Told to assistant.
- **diagnosisSecond** (text): The second diagnosis.md is written, after the first rediagnosis, and it names a severity. Said by assistant. Told to engineer.
- **wrongSecond** (text): The second diagnosis is wrong too, and why; the engineer wants another rediagnosis. Said by engineer. Told to assistant.
- **diagnosisThird** (text): The third and last diagnosis.md is written, after the second rediagnosis, and it names a severity. Said by assistant. Told to engineer.
- **mitigates** (yes): The engineer has decided to mitigate and fixes it now. Said by engineer. Told to nobody: the engineer does it themselves; the others are asked when it is their turn.
- **falseAlarm** (yes): The alert is a false alarm; the incident is closed. Said by engineer. Told to oncall, commander, assistant. Leads to Handling: over; Postmortem: over.
- **mitigation** (text, may be said again): What the engineer did to mitigate. Said by engineer. Told to assistant.
- **commanderSays** (back / notBack, may be said again): Whether the service is back, in the word of the incident commander. Said by commander. Told to engineer.
- **engineerSays** (back / notBack, may be said again): Whether the service is back, in the word of the engineer. Said by engineer. Told to oncall, commander.
- **declines** (text): The engineer who acknowledged, or the incident commander, turns down a later step, and why. Said by engineer, commander. Told to manager, engineer, commander. Leads to Handling: over; Postmortem: over.
- **postmortem** (text, may be said again): The draft of postmortem.md is written. Said by assistant. Told to engineer, commander. Leads to Postmortem: over.
- **noPostmortem** (text, may be said again): The assistant can not draft the postmortem; it is missing and somebody has to write it by hand. Said by assistant. Told to nobody: the stage Missing tells the engineer, the commander and the manager at once.
- **downAgain** (text, may be said again): The service is down again, or was not really back, after it had been confirmed back. Said by engineer, commander. Told to engineer, commander, assistant, oncall. Leads to Handling: Mitigate; Postmortem: Draft.
- **severitySet** (yes): The engineer has named the severity themselves. Said by engineer. Told to nobody: the severity itself is told on.
- **ackTooLate** (yes, may be said again): The on-call or the backup engineer acknowledges only after the backup's 15 minutes are over and the incident is escalated. Said by oncall, backup. Told to manager. Excludes ackOncall, lateAck, ackBackup.

## Rules for every message

- The role 'engineer' is always the person who acknowledged, on-call or backup; nobody else gets those messages.
- Every page and every request about the diagnosis or the postmortem holds the alert itself.
- A message that asks for a decision holds the latest diagnosis with cause, affected services and severity, or says clearly that none was produced.
- A message to the engineering manager about an escalation says why it is escalated, who was paged or has declined, and what is known and done so far.
- After two rediagnoses a further one is not offered, and the incident is not escalated for that reason.

## Ends

- **resolved**: Resolved: the service is confirmed back, and for SEV1 and SEV2 the postmortem is drafted. When Handling is over and (commanderSays is "back" or engineerSays is "back") and (severity is "SEV3" or postmortem and Postmortem is over) and not declines and not falseAlarm.
- **resolvedWithoutPostmortem**: Resolved: the service is confirmed back, but the postmortem is missing and has to be written by hand. When Handling is over and Postmortem is over and noPostmortem and not declines and not falseAlarm.
- **closedFalseAlarm**: False alarm: the incident is closed. When falseAlarm.
- **escalated**: Escalated: the engineering manager has the incident. When (declines or Paging is over and not ackOncall and not lateAck and not ackBackup).

## What the text left open

- What happens when the engineer finds the diagnosis wrong again after two rediagnoses? The engineer chooses between mitigate and false alarm only; it is not escalated.
- What happens when the incident commander or the engineer says the service is not back? Back to the engineer, who mitigates again and records what they did; then confirmation is asked again.
- Where does the incident go when the engineer who acknowledged, or the incident commander, turns down a later step? It is escalated to the engineering manager.
- What happens when the assistant cannot produce the diagnosis? The engineer decides without one, is told clearly that none was produced, and sets the severity.
- How does a resolved SEV1 or SEV2 incident end when the assistant cannot draft the postmortem? Resolved, saying that the postmortem is missing so that someone writes it by hand.
- How often may mitigation be repeated, and how long may diagnosis, decision, mitigation, confirmation and postmortem take? Not answered by the owner. Assumed: five rounds of mitigation, then the lead decides; the limits in the stages after the acknowledgement are assumed too.
- What if a paged engineer says at once that they can not take it, or the on-call engineer acknowledges late? Not answered by the owner. Assumed: a refusal counts like a missed page, without waiting; a late acknowledgement counts as long as the backup has not acknowledged, and the backup is told.
