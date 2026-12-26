```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks page
  role_on_call_engineer-->>Incident: answers page
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, diagnosisFeedback)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DecideFinal: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Incident->>role_backup_engineer: PageBackup: asks page
  role_backup_engineer-->>Incident: answers page
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigation (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigation
  Incident->>role_incident_commander: CommanderConfirm: asks confirmation
  role_incident_commander-->>Incident: answers confirmation
  Incident->>role_on_call_engineer: EngineerConfirm: asks confirmation (or backup engineer)
  role_on_call_engineer-->>Incident: answers confirmation
  Note over Incident: again: CommanderConfirm —notConfirmed→ Mitigate
  Note over Incident: again: EngineerConfirm —notConfirmed→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
```
