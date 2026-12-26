```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  actor role_backup_engineer as backup engineer
  participant Incident_agent as Incident agent
  actor role_incident_commander as incident commander
  Note over Incident: Acknowledge
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: again: PageOnCall —passedOn→ PageBackup
  Note over Incident: Assess
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, feedback)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, affectedServices, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: Restore
  Incident->>role_on_call_engineer: Mitigate: asks record (or backup engineer)
  role_on_call_engineer-->>Incident: answers record
  Incident->>role_incident_commander: ConfirmService: asks confirmService
  role_incident_commander-->>Incident: answers confirmService
  Note over Incident: again: ConfirmService —stillDown→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortemDrafted
  Note over Incident: again: Acknowledge —passedOn→ Escalate
  Note over Incident: again: Assess —steppedOut→ Escalate
  Note over Incident: again: Assess —checkFailed→ Escalate
  Note over Incident: again: Assess —failed→ Escalate
  Note over Incident: again: Restore —sev2→ Postmortem
  Note over Incident: again: Restore —steppedOut→ Escalate
  Note over Incident: again: Postmortem —drafted→ Close
  Note over Incident: again: Postmortem —checkFailed→ Close
  Note over Incident: again: Postmortem —failed→ Close
```
