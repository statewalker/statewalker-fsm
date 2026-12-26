```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor role_on_call_engineer as on-call engineer
  participant IncidentRunbook_agent as IncidentRunbook agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  IncidentRunbook->>role_on_call_engineer: PageOnCall: asks page
  role_on_call_engineer-->>IncidentRunbook: answers page
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, feedback)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, diagnosisUsable, severity
  IncidentRunbook->>role_backup_engineer: PageBackup: asks backupPage
  role_backup_engineer-->>IncidentRunbook: answers backupPage
  IncidentRunbook->>role_on_call_engineer: Decide: asks choice (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers choice
  IncidentRunbook->>role_on_call_engineer: DecideUnaided: asks unaided (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers unaided
  IncidentRunbook->>role_on_call_engineer: Mitigate: asks mitigation (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>role_incident_commander: ConfirmService: asks confirmation
  role_incident_commander-->>IncidentRunbook: answers confirmation
  IncidentRunbook->>IncidentRunbook_agent: Postmortem (postmortem.md, alert, confirmedBy, diagnosisUsable, mitigationNotes, severity)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, Postmortem_rounds, postmortemStatus
  Note over IncidentRunbook: again: PageOnCall —unanswered→ PageBackup
  Note over IncidentRunbook: again: Diagnose —failed→ DecideUnaided
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Diagnose
  Note over IncidentRunbook: again: PageBackup —unanswered→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: Decide —gaveUp→ Escalate
  Note over IncidentRunbook: again: DecideUnaided —mitigate→ Mitigate
  Note over IncidentRunbook: again: DecideUnaided —gaveUp→ Escalate
  Note over IncidentRunbook: again: Mitigate —gaveUp→ Escalate
  Note over IncidentRunbook: again: ConfirmService —confirmed→ CheckPostmortem
  Note over IncidentRunbook: again: ConfirmService —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmService —gaveUp→ Escalate
  Note over IncidentRunbook: again: Postmortem —drafted→ Close
  Note over IncidentRunbook: again: Postmortem —checkFailed→ Close
  Note over IncidentRunbook: again: Postmortem —failed→ Close
```
