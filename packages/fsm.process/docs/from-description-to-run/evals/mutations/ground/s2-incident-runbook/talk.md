# Round 1

**q1. What escalated means** (Purpose and ends): When neither engineer acknowledges and the runbook stops at the engineering manager, is the incident finished as far as this process is concerned, even though the service may still be down? For example, if the manager then finds someone to fix it, does that work happen outside the runbook?
Recommended: Yes. Escalated is a final end: the manager has been told, nobody has fixed anything yet, and whatever follows (including any postmortem) is handled outside this process.

**q2. When an incident is resolved** (Purpose and ends): For a SEV1 or SEV2, is the incident resolved only once the postmortem is finished, or as soon as the service is confirmed back, with the postmortem following?
Recommended: The service being confirmed back is recorded as the moment of recovery, but the incident ends as resolved only when the postmortem is accepted. A SEV3 is resolved at the engineer's confirmation.

**q3. Rediagnosis limit reached** (Limits and exceptions): The engineer has asked for a rediagnosis twice and the third diagnosis is still wrong. What may they do then?
Recommended: They may no longer choose rediagnose. They choose mitigate, relying on their own written diagnosis, or false alarm. The incident does not escalate just because the assistant was wrong.

**q4. Who settles the severity** (Roles): Severity decides who confirms recovery and whether there is a postmortem, yet the assistant sets it. If the assistant says SEV3 and the engineer believes it is SEV1, can the engineer change it directly without using up a rediagnosis?
Recommended: Yes. The assistant proposes the severity and the engineer has the final word. They may change it at the decision or during mitigation, with a one-line reason, and the latest severity determines what follows.

**q5. Late acknowledgement** (Interactions): The on-call engineer acknowledges at minute 17, after the backup has been paged but before the backup answers. Does that count, and who owns the incident if both then acknowledge?
Recommended: Yes, it counts. Until the incident is escalated, the first person to acknowledge owns it, whichever of the two it is, and the other is told they are not needed. An acknowledgement after escalation does not restart the runbook; the person is directed to the manager.

**q6. Silence after acknowledging** (Limits and exceptions): An engineer acknowledges, the diagnosis is ready, and then they go silent: no decision, or no mitigation notes. The text sets no limit after acknowledgement. What should happen?
Recommended: If there is no decision within 15 minutes of the diagnosis, remind them once; after 15 more minutes, page the other engineer to take over, and if they do not answer within 15 minutes, escalate to the manager. During mitigation there is no fixed deadline, but the engineer is asked for a status every 30 minutes, and two unanswered requests trigger the same handover.

**q7. Who is the incident commander** (Roles): The incident commander appears only when a SEV1 needs confirming. Who is that person, when are they brought in, and may they be the same person as the engineer who did the fix?
Recommended: The commander is a named person on a rota, never the engineer who did the mitigation. They are notified as soon as the engineer settles on SEV1, and their only decision in this process is whether the service is back.

**q8. Mitigation does not work** (Interactions): The engineer records a fix, but the service is not back, either because the commander refuses to confirm a SEV1 or because the engineer sees it failed. Where does the incident go?
Recommended: It goes back to mitigation with the reason recorded, as many times as needed. The engineer may also return to diagnosis if the cause turns out to be wrong, which counts toward the limit of two rediagnoses.

**q9. Who accepts the postmortem** (Artefacts): The assistant drafts the postmortem, but the text names nobody who reviews it. Who accepts it, can they send it back, and by when must it be done?
Recommended: The engineer who mitigated reviews it, corrects it or sends it back with comments as often as needed, and accepts it within 5 working days of recovery. For SEV1 the incident commander must also accept it. If the deadline passes, the engineering manager is told and the incident stays open.

**q10. Several alerts, one problem** (Entities): The database fails and monitoring raises six alerts in three minutes, or the same alert fires again while the incident is still open. Is each alert its own incident with its own page?
Recommended: No. A repeat of an alert whose incident is still open is attached to that incident without a new page. A different alert opens its own incident, unless the engineer states that it belongs to an open one and merges it. An alert that fires after its incident has closed always opens a new incident.

## The owner

**q1** Yes. Yes

**q2** Yes. Yes

**q3** Yes. Yes

**q4** Yes. Yes

**q5** Yes. Yes

**q6** No handover to the other engineer: with no decision 15 minutes after the diagnosis the owner is reminded, and after another 15 the incident goes to the engineering manager and ends as escalated. Mitigation has no fixed deadline, but the owner is asked for a status every 30 minutes, and two unanswered requests in a row also escalate it to the manager.

**q7** Yes. Yes

**q8** It goes back to mitigation with what is still broken, as many times as needed, and the engineer adds to the notes. It does not return to diagnosis: if the cause turns out to be wrong, the engineer works from their own understanding and writes the real cause in the notes.

**q9** Only the engineer who owns the incident checks it, correcting factual errors directly; the commander does not accept it and there is no send-back cycle. There is no hard deadline: a slow check earns only reminders, not escalation, and the incident stays open until the check is done.

**q10** No, it is one incident per problem: any alert for the same problem, whether a repeat or a different alert such as the six from one database failure, joins the open incident without a new page. An alert opens its own incident only if it cannot be tied to an open one, and the owner may then merge it; after an incident has closed, a new alert always opens a new incident that refers to the old one if the problem is the same.

# Round 2

**q11. Problem returns while the postmortem is open** (Entities): A SEV1 is confirmed back on Monday, and its postmortem is still unchecked on Wednesday when the same alert fires again. The incident is still open, so under your rule the alert would join it and nobody would be paged. Is that what you want?
Recommended: No. Alerts join an incident without a page only until recovery is confirmed. After that, an alert for the same problem opens a new incident that refers to the old one and pages the on-call engineer, while the old postmortem continues separately.

**q12. Who ties alerts together** (Roles): Who decides that a new alert belongs to an open incident, and what happens when that is doubtful or turns out to be wrong? For example, a payment alert is joined to a database incident but has a separate cause, so nobody was paged for it.
Recommended: The assistant decides, joining an alert only when it can state the reason, and opening a new incident when in doubt. The owner is told of every joined alert and may split it off, which opens a new incident with its own page.

**q13. How a merged incident ends** (Purpose and ends): When the owner merges one incident into another, how does the merged one end, given that the only ends are resolved, false alarm and escalated? And if the two have different owners, who continues?
Recommended: It ends as a fourth outcome, merged, with a reference to the surviving incident and no postmortem of its own. The older incident survives and its owner continues; the other owner is released, and the higher of the two severities applies.

**q14. Commander silent or absent** (Limits and exceptions): The engineer reports a SEV1 as fixed and the incident commander does not answer. How long do we wait, and what happens then?
Recommended: Remind the commander after 15 minutes. After another 15, ask the engineering manager to confirm in their place. The incident stays open and is not escalated, and the engineer can never confirm a SEV1 alone.

**q15. No usable diagnosis** (Limits and exceptions): What happens if the assistant produces no diagnosis, or cannot find a probable cause? The engineer's 15-minute decision clock starts only at the diagnosis, so without one the incident could wait forever.
Recommended: The assistant has 10 minutes for each attempt. If it finds no cause, it says so and lists what it checked and its best severity estimate. If nothing arrives in time, the engineer is told and decides without it, setting the severity themselves, and the decision clock starts then. A failed attempt does not count as a rediagnosis.

**q16. Acting before the diagnosis** (Stages and their contracts): Does diagnosis start when the alert arrives or only after someone acknowledges, and may an engineer who already knows the cause start fixing before the diagnosis is ready?
Recommended: Diagnosis starts with the alert, in parallel with paging, so it is ready as early as possible. The engineer may choose mitigate or false alarm at any time after acknowledging; the diagnosis is still completed for the record, and the engineer settles the severity before recovery is confirmed.

**q17. Owner cannot continue** (Interactions): Two hours into mitigation the owner's shift ends, or they realise they cannot fix the problem. May they hand the incident to a colleague or escalate it themselves, rather than having to go silent first?
Recommended: Yes to both. They may hand it to a named engineer, who becomes the owner only on accepting; until then the original owner remains responsible. They may also escalate to the engineering manager at any time with a reason, which ends the incident as escalated.

**q18. False alarm rules** (Stages and their contracts): May the engineer close any incident as a false alarm alone, even one the assistant rated SEV1, and may they still do so after they have started mitigating?
Recommended: Yes to both, with a written reason. No commander confirmation or postmortem is needed. It is allowed only if no service was actually affected; a real problem that cleared by itself goes through mitigation as "recovered without action" and is resolved according to its severity.

**q19. What the notes and postmortem contain** (Artefacts): What must the mitigation notes and the postmortem contain to be complete? For example, is "restarted it" enough as a note, and must a postmortem name follow-up actions?
Recommended: The notes state what was done, when, the result and the real cause if it differs from the diagnosis; "restarted it" alone is not enough. The postmortem contains a summary, timeline, impact, cause, the fix and follow-up actions with proposed owners. Unknown facts are marked as unknown, never invented. Tracking the follow-up actions is outside this process.

**q20. Postmortem reminders** (Limits and exceptions): How often is the owner reminded about an unchecked postmortem, and what if they can no longer check it, for example because they are on long leave or have left the company?
Recommended: Remind them once every 2 working days for as long as it takes, with no escalation. If they are unavailable, the engineering manager names another engineer to do the check, and the incident stays open until it is done.

## The owner

**q11** Yes. Yes

**q12** Yes. Yes

**q13** There is no fourth outcome: the merged incident's alerts and history become part of the older one, which keeps its owner and gives both their single ending, whether resolved, false alarm or escalated. The other owner is released, and the higher severity applies unless the remaining owner corrects it.

**q14** Yes. Yes

**q15** Yes. Yes

**q16** Diagnosis starts only when someone acknowledges, not when the alert arrives. The owner may start mitigating before it is ready, because restoring service comes first; the diagnosis is still completed for the record and the owner settles the severity before confirmation, but a false alarm waits until they have read the diagnosis.

**q17** Not to a colleague: whoever acknowledged stays the owner to the end, though they may bring in anyone to help while keeping ownership. If they cannot continue, they may hand the incident to the engineering manager at any time with a reason, which ends it as escalated.

**q18** Yes. Yes

**q19** Yes. Yes

**q20** Yes. Yes

# Round 3

**q21. Paged while already busy** (Limits and exceptions): The on-call engineer is fixing a SEV1 when an unrelated alert opens a second incident. Are they paged for it as usual, and may they refuse the page so that the backup is paged at once instead of after 15 minutes?
Recommended: Yes to both. The on-call engineer is always paged first, and either engineer may decline. A decline by the on-call engineer pages the backup at once; a decline by the backup escalates at once, unless the on-call engineer has acknowledged meanwhile. One person may own several incidents, each with its own clocks.

**q22. What the manager receives** (Artefacts): When an incident is escalated, what must the engineering manager receive, and does the incident end when the message is sent or only when the manager answers?
Recommended: They receive the alerts, the reason for escalation, who was paged and when, and any diagnosis and notes so far. The incident ends as escalated when the message is sent; no answer is awaited, and nobody else is contacted if the manager is silent.

**q23. Nobody confirms a SEV1** (Limits and exceptions): The commander stays silent for 30 minutes, the engineering manager is asked to confirm in their place, and the manager does not answer either. What then?
Recommended: Both are reminded every 30 minutes until one of them answers, and the first answer counts. The incident stays open and unconfirmed. The owner is not asked for status while waiting, and the wait never escalates the incident.

**q24. Changing severity late** (Roles): Until when may the owner change the severity? For example, the commander refuses to confirm a SEV1 and the owner then lowers it to SEV2 and confirms it alone, or a SEV2 already confirmed as back turns out during the postmortem to have been a SEV1.
Recommended: The owner may change it freely until they first report the service as back. After that they may raise it but not lower it. Raising it to SEV1 before recovery is confirmed brings in the commander; raising it afterwards only corrects the record and the postmortem, with no new confirmation, though a SEV3 raised to SEV2 or SEV1 before it closes then needs a postmortem.

**q25. What counts as back** (Stages and their contracts): What must be true before anyone confirms that the service is back? For example, five of the six joined alerts have cleared and one is still firing, or users are served through a temporary workaround.
Recommended: Every affected service works for its users again and every joined alert has cleared, or the person confirming records why a remaining alert does not matter. A temporary workaround counts as back, provided the notes say it is temporary and the permanent fix is listed as a follow-up.

**q26. New alert after the diagnosis** (Stages and their contracts): The diagnosis is written and the owner is deciding or already mitigating when another alert joins the incident and shows a further service affected. Is the diagnosis redone?
Recommended: No. The owner is told, and the alert is added to the incident's record with the assistant's reason for joining it. The diagnosis stays as written and the clocks do not restart. The owner may ask for a rediagnosis if they have not yet decided, within the limit of two, or adjust the severity themselves.

**q27. When a merge is allowed** (Entities): Until what point may two incidents be merged? For example, may a new incident be merged into an older one whose service is already confirmed back and which is only waiting for its postmortem check?
Recommended: Only while neither has had recovery confirmed and neither has ended. The owner of either incident may merge them, and the older one continues from the stage it has reached. If the older one was awaiting confirmation, it returns to mitigation, because the added problem must also be fixed.

**q28. Postmortem draft missing** (Limits and exceptions): What if the assistant fails to produce the postmortem draft, or the mitigation notes are too thin to write one from? When is the draft due, and who fills the gap?
Recommended: The draft is due within 1 hour of confirmed recovery. If the notes are thin, the assistant asks the owner once and otherwise marks the gaps as unknown for the owner to fill during the check. If no draft arrives, the assistant tries once more; if that fails too, the owner is told and writes it, with the same reminders as for the check.

## The owner

**q21** Yes. Yes

**q22** Yes. Yes

**q23** Yes. Yes

**q24** Yes. Yes

**q25** Yes. Yes

**q26** Yes. Yes

**q27** Yes. Yes

**q28** Yes. Yes

# Round 4

**q29. Merging into an incident nobody owns yet** (Entities): The older incident is still waiting for someone to acknowledge it when the owner of a newer one sees that both are the same problem and merges them. The older incident survives but has no owner to keep. Who owns it, and does its paging continue?
Recommended: The person who merged them becomes the owner of the surviving incident, as if they had acknowledged it. Its paging stops at once, anyone already paged is told they are not needed, and it cannot escalate for lack of acknowledgement. Any diagnosis already written for the newer incident carries over, so diagnosis does not start again.

## The owner

**q29** Yes. Yes
