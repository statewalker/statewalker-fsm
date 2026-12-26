```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor role_on_call_engineer as on-call engineer
  participant IncidentRunbook_agent as IncidentRunbook agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  IncidentRunbook->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>IncidentRunbook: answers pageOnCall
  Note over IncidentRunbook: Assessment
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, diagnosis, objections, rediagnoses)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, diagnosis
  IncidentRunbook->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers decide
  IncidentRunbook->>role_on_call_engineer: DecideLast: asks decideLast (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers decideLast
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  IncidentRunbook->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>IncidentRunbook: answers pageBackup
  Note over IncidentRunbook: Recovery
  IncidentRunbook->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers mitigate
  IncidentRunbook->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>IncidentRunbook: answers commanderConfirm
  IncidentRunbook->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers engineerConfirm
  IncidentRunbook->>IncidentRunbook_agent: Postmortem (postmortem.md, alert, diagnosis, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, Postmortem_rounds
  Note over IncidentRunbook: again: CommanderConfirm —notBack→ Mitigate
  Note over IncidentRunbook: again: EngineerConfirm —confirmed→ Postmortem
  Note over IncidentRunbook: again: EngineerConfirm —notBack→ Mitigate
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Assessment
```
