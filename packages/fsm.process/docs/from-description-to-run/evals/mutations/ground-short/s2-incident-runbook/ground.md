## Purpose and ends
Takes a monitoring alert to one of three ends:
- **Resolved:** recovery is confirmed by the person the severity requires. For SEV1/SEV2 the owning engineer has also checked the postmortem (owner). SEV3 ends on the engineer's own confirmation.
- **False alarm:** the owning engineer closes it alone, with a reason, at any severity; it ends immediately, with no commander confirmation or postmortem (owner).
- **Escalated:** the incident is with the engineering manager and the runbook stops. Causes: nobody acknowledged; no decision; silence during mitigation; handover by the engineer (all but the first: owner).

## Roles
- **Owning engineer:** the first of on-call and backup to acknowledge; keeps the incident (owner). Wants the service back. Decides mitigate, false alarm or rediagnose; has the final word on severity, set when deciding (owner); decides whether an alert is the same problem, and whether to hand over during mitigation (owner). Never confirms a SEV1 alone.
- **Backup engineer:** paged when the on-call engineer has not acknowledged within 15 minutes; owns the incident only if they acknowledge first (owner). Never paged again because the owning engineer goes silent (owner).
- **Assistant (AI):** diagnoses, proposes severity, drafts the postmortem, may suggest that alerts match (owner). Never decides the outcome, final severity or a match.
- **Incident commander:** confirms SEV1 recovery, answering only yes or no (owner). Never the engineer who did the fix; never decides on escalation; has no say in lowering a SEV1 (owner).
- **Engineering manager:** receives escalated incidents. Gives the SEV1 confirmation only if the commander stays silent (owner).
- **Monitoring:** raises alerts.

## Entities and their lifecycles
- **Incident:** paged → acknowledged → diagnosed → decided → mitigating → recovery confirmed → resolved; or leaves as false alarm or escalated (see Stages).
- **Alert:** joins an open incident if it concerns the same problem, whatever the service, and pages nobody; otherwise starts its own (owner). A problem returning after closure starts a new incident referring to the old one (owner).
- **Diagnosis:** written → accepted by a decision, or rejected with a reason and rewritten. At most three versions.
- **Severity:** proposed by the assistant → kept or corrected by the engineer when deciding, at no rediagnosis cost. The decided value governs confirmation and postmortem (owner).
- **Postmortem:** drafted → checked, factual errors corrected by the engineer (owner).

## Interactions
- **Monitoring → on-call, then backup:** page. Paging the backup does not cancel the on-call engineer's page: their late acknowledgement counts until the backup acknowledges (owner).
- **Assistant → engineer:** diagnosis; a decision, reminder or escalation follows.
- **Engineer → assistant:** rediagnose with a reason, at most twice.
- **Engineer → commander (SEV1):** claim that service is back. Yes confirms; no returns it to the same engineer with what is still broken, for unlimited rounds (owner).
- **Engineer → others:** may bring in help while keeping ownership (owner).
- **Engineer → manager:** handover during mitigation; ends as escalated (owner).
- **Assistant → engineer:** postmortem draft; no send-back loop (owner).

## Stages and their contracts
- **Page.** Needs: an alert not joined to an open incident. Gives: an owning engineer. Goal: someone responsible. Holds when: the on-call or backup engineer has acknowledged; the first to do so owns it, even an on-call engineer past their own 15 minutes (owner). Out: diagnose; escalated.
- **Diagnose.** Needs: acknowledged incident, alert, any rejection reason. Gives: `diagnosis.md`. Goal: a basis for deciding. Holds when: cause, affected services and severity are present. Out: decide.
- **Decide.** Needs: diagnosis. Gives: a choice and final severity. Goal: settle the course. Holds when: the owning engineer chose; rediagnose or false alarm carries a reason. Out: mitigate; false alarm; rediagnose while retries remain; escalated on silence. Handover is not a choice here (owner).
- **Mitigate.** Needs: the mitigate choice. Gives: notes, confirmed recovery. Goal: service back. Holds when: notes exist and the commander (or manager standing in) confirmed for SEV1, or the engineer for SEV2/SEV3. Out: postmortem (SEV1/SEV2); resolved (SEV3); escalated; false alarm if nothing was ever broken (owner). No return to diagnosis (owner).
- **Postmortem.** Needs: SEV1/SEV2, confirmed recovery, alert, diagnosis, notes. Gives: checked `postmortem.md`. Goal: an accurate account. Holds when: the owning engineer checked it (owner). Out: resolved.

## Artefacts
- **`diagnosis.md`:** judged by the owning engineer.
- **Mitigation notes:** what was done, the real cause if different, or that no fix was needed (owner).
- **`postmortem.md`:** accepted by the owning engineer's check (owner).
- **Recovery time:** recorded at confirmation (owner).

## Limits and exceptions
All are the owner's.
- **Third diagnosis still wrong:** only mitigate or false alarm remain; the engineer may mitigate on their own understanding.
- **No decision:** reminder 15 minutes after the diagnosis; after 15 more, escalated.
- **Mitigation:** no deadline or attempt limit. Progress is asked for hourly; any reply keeps ownership; 30 minutes without one means escalated.
- **Commander silent:** paged again after 15 minutes; after 15 more the manager confirms instead. The incident stays open meanwhile.
- **Slow postmortem check:** reminders only.
- **Unclear alert match:** if the owning engineer says it is different, or is silent for 15 minutes, it becomes its own incident, paged as usual.
- **Real failure that cleared itself:** confirmation and postmortem still apply by severity.
