%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  Note over IncidentRunbook: Paging
  IncidentRunbook->>Person: PageOnCall: asks pageOnCall
  Person-->>IncidentRunbook: answers pageOnCall
  IncidentRunbook->>Person: PageBackup: asks pageBackup
  Person-->>IncidentRunbook: answers pageBackup
  Note over IncidentRunbook: again: PageOnCall —expired→ StartBackupWindow
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: Diagnosis
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, correction, rediagnoses)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, rediagnoses, services, severity
  IncidentRunbook->>Person: Decide: asks decide
  Person-->>IncidentRunbook: answers decide
  IncidentRunbook->>Person: DecideLast: asks decideLast
  Person-->>IncidentRunbook: answers decideLast
  Note over IncidentRunbook: again: Diagnose —diagnosed→ CheckRediagnoses
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: Resolution
  IncidentRunbook->>Person: Mitigate: asks mitigation
  Person-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>Person: ConfirmService: asks confirmService
  Person-->>IncidentRunbook: answers confirmService
  IncidentRunbook->>IncidentRunbook_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, DraftPostmortem_rounds
  Note over IncidentRunbook: again: ConfirmService —confirmed→ DraftPostmortem
  Note over IncidentRunbook: again: ConfirmService —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmService —declined→ Mitigate
  Note over IncidentRunbook: again: DraftPostmortem —drafted→ Close
  Note over IncidentRunbook: again: Resolution —declined→ Diagnosis
