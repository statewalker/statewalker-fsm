```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, objection)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, affectedServices, severity
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: Mitigate: asks mitigation (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigation
  Incident->>role_incident_commander: ConfirmBack: asks serviceBack
  role_incident_commander-->>Incident: answers serviceBack
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortem
  Note over Incident: again: PageOnCall —expired→ PageBackup
  Note over Incident: again: Diagnose —failed→ Escalate
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: PageBackup —declined→ Escalate
  Note over Incident: again: PageBackup —expired→ Escalate
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: Decide —handedOver→ Escalate
  Note over Incident: again: Mitigate —handedOver→ Escalate
  Note over Incident: again: ConfirmBack —confirmed→ PostmortemRoute
  Note over Incident: again: ConfirmBack —notBack→ Mitigate
  Note over Incident: again: ConfirmBack —handedOver→ Escalate
  Note over Incident: again: Postmortem —failed→ MissingPostmortem
```
