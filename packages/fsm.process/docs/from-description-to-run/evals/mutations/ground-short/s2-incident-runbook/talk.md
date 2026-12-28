# Round 1

**q1. Rediagnosis limit reached** (Limits and exceptions): The engineer has sent the diagnosis back twice and the third version is still wrong. What happens then? Should the assistant stop, leaving the engineer to choose only between mitigating on their own understanding, closing as a false alarm, or escalating to the engineering manager?
Recommended: Yes. After two rediagnoses the assistant stops, and the engineer must choose mitigate, false alarm or escalate to the engineering manager. Escalating ends the incident as escalated.

**q2. Silence after acknowledging** (Limits and exceptions): Ana acknowledges the page, the diagnosis is ready, and Ana never makes a decision. Should there be a time limit, after which the backup is paged and then, if the backup is silent too, the engineering manager?
Recommended: Yes. The engineer has 30 minutes from receiving the diagnosis to decide. After that the backup is paged and takes over the decision under the usual 15-minute acknowledgement rule. If the backup does not acknowledge, the incident ends as escalated.

**q3. The mitigation does not work** (Stages and their contracts): The engineer chose mitigate, but the fix fails or they find they cannot fix it. May they try again, go back for a new diagnosis (if any of the two retries remain), or hand the incident to the engineering manager, as they judge best?
Recommended: Yes, all three are open to the engineer. Mitigation attempts have no fixed limit, a return to diagnosis counts towards the same limit of two, and handing over to the manager ends the incident as escalated.

**q4. Commander says the service is not back** (Interactions): In a SEV1, the engineer says it is fixed but the incident commander says the service is still down. Does the incident go back to the same engineer to continue mitigating, as many times as needed, until the commander confirms?
Recommended: Yes. It returns to mitigation with the commander's reason, with no limit on repeats. The incident cannot be resolved without the commander's confirmation, and either of them may escalate to the engineering manager.

**q5. Who the commander is, and their silence** (Roles): Is the incident commander always a different person from the engineer who made the fix, and if they do not answer a SEV1 confirmation request within 15 minutes, does the engineering manager confirm in their place?
Recommended: Yes. The commander is a named person on duty who is never the engineer who did the fix. After 15 minutes of silence the engineering manager is asked to confirm instead, and the incident stays open until one of them does.

**q6. Who has the final say on severity** (Roles): The assistant writes SEV3, but the engineer believes it is SEV1. Severity decides whether the commander must confirm and whether a postmortem is needed. Can the engineer change it directly, at any time before the incident closes, without using up a rediagnosis?
Recommended: Yes. The assistant only proposes the severity and the engineer's word is final. They may raise or lower it until closure, but lowering a SEV1 needs the incident commander's agreement.

**q7. False alarm on a serious diagnosis** (Purpose and ends): The diagnosis says SEV1, but the engineer judges it a false alarm. Is the engineer's decision alone enough to close the incident, whatever the severity, with no postmortem?
Recommended: Yes. The engineer who acknowledged can close any incident as a false alarm alone, giving a reason. It ends immediately, with no commander confirmation and no postmortem.

**q8. Accepting the postmortem, and when the incident ends** (Artefacts): For SEV1 and SEV2, must a person accept the assistant's postmortem draft before the incident counts as resolved, with the option to send it back for changes?
Recommended: Yes. The engineer who handled the incident reviews the draft and may send it back with comments until satisfied. The incident ends as resolved only once they accept the postmortem; for SEV3 it ends on the engineer's confirmation of the fix.

**q9. More alerts for the same problem** (Entities): While Ana is working on an incident, monitoring raises three more alerts for the same service. Do they join the open incident instead of each paging someone and starting a new run?
Recommended: Yes. Alerts for a service that already has an open incident are added to it and page nobody. An alert for a different service, or one arriving after the incident has ended, starts a new incident.

## The owner

**q1** The assistant stops after the third diagnosis, but only mitigate and false alarm remain; escalation is not a third choice at this decision. An engineer who still disagrees mitigates on their own understanding and writes down the real cause, and if they then cannot fix it they may hand it to the engineering manager, which ends it as escalated.

**q2** There is a limit, but the backup is not paged again, because whoever acknowledged keeps the incident. Ana is reminded 15 minutes after the diagnosis arrives, and after another 15 minutes of silence the incident goes straight to the engineering manager and ends as escalated.

**q3** They may try again without limit, bring in help while keeping ownership, or hand it to the engineering manager, which ends it as escalated. There is no return to diagnosis once mitigate is chosen: rediagnose belongs to the decision step, and an engineer who finds a different cause works on that understanding and records it in the notes.

**q4** It does go back to the same engineer with what is still broken, with no limit on rounds, and it is never resolved without a confirmation. But the commander only answers yes or no; handing the incident to the engineering manager is the owning engineer's call, and the manager confirms in the commander's place only if the commander stays silent.

**q5** The commander is always someone other than the engineer who did the fix, but 15 minutes of silence only gets them paged again. After another 15 minutes the engineering manager gives the confirmation instead, and the incident stays open meanwhile.

**q6** The engineer's word is final and costs no rediagnosis, but they correct the severity when making the decision, not at any time until closure, and that severity then governs the confirmation and the postmortem. Lowering a SEV1 needs nobody's agreement, including the commander's.

**q7** Yes. Yes

**q8** The engineer who owned the incident must check the draft before it counts as resolved, but they correct factual errors themselves; there is no approval loop of sending it back until satisfied. A slow check only earns reminders, recovery time is recorded at the confirmation, and a SEV3 ends on the engineer's own confirmation.

**q9** They join the open incident and page nobody if they concern the same problem; the test is the problem, not the service. A different problem on the same service starts its own incident, an alert from another service caused by the same problem joins the open one, and a problem that returns after closure starts a new incident referring to the old one.

# Round 2

**q10. Who judges that it is the same problem** (Roles): Ana is working on an incident when an alert arrives from another service, and it is not clear whether the cause is the same. Does Ana, as the owning engineer, decide whether it joins the open incident, with the alert treated as a new incident and paged normally if Ana has not said it is the same problem within 15 minutes?
Recommended: Yes. The assistant may suggest a match, but the owning engineer decides. If they say it is different, or say nothing for 15 minutes, it becomes its own incident and the on-call engineer is paged as usual.

**q11. Silence during mitigation** (Limits and exceptions): Ana chose mitigate, and hours later has neither recorded a fix, asked for help nor handed the incident over. Is Ana reminded regularly, with the incident going to the engineering manager and ending as escalated if the reminders go unanswered?
Recommended: Yes. Mitigation itself has no deadline, but the engineer is asked for a sign of progress every hour. Any reply keeps the incident with them; if they do not answer within 30 minutes of being asked, it goes to the engineering manager and ends as escalated.

**q12. Nothing to fix after choosing mitigate** (Purpose and ends): Ana chose mitigate on a SEV2, then finds either that the alert was wrong and nothing ever broke, or that the service really failed but recovered by itself. May Ana still close the first as a false alarm, while the second follows the normal path to resolved, with confirmation and a postmortem?
Recommended: Yes. If nothing was ever broken, the engineer may close it as a false alarm during mitigation, with a reason and no postmortem. If there was a real failure that cleared by itself, they record that no fix was needed, and the confirmation and postmortem for its severity still apply.

## The owner

**q10** Yes. Yes

**q11** Yes. Yes

**q12** Yes. Yes
