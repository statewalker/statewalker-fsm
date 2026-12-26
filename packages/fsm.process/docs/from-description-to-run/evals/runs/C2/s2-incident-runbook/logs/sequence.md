%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  IncidentRunbook->>Person: PageOnCall: asks pageOnCall
  Person-->>IncidentRunbook: answers pageOnCall
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, rediagnoseReason)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, severity
  IncidentRunbook->>Person: PageBackup: asks pageBackup
  Person-->>IncidentRunbook: answers pageBackup
  IncidentRunbook->>Person: Decide: asks decide
  Person-->>IncidentRunbook: answers decide
  IncidentRunbook->>Person: Mitigate: asks mitigation
  Person-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>Person: ConfirmService: asks confirmService
  Person-->>IncidentRunbook: answers confirmService
  IncidentRunbook->>IncidentRunbook_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, DraftPostmortem_rounds
  Note over IncidentRunbook: again: PageOnCall —expired→ PageBackup
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Diagnose
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: Decide —declined→ Escalate
  Note over IncidentRunbook: again: Mitigate —declined→ Decide
  Note over IncidentRunbook: again: ConfirmService —confirmed→ DraftPostmortem
  Note over IncidentRunbook: again: ConfirmService —notBack→ Mitigate
  Note over IncidentRunbook: again: DraftPostmortem —drafted→ Resolve
