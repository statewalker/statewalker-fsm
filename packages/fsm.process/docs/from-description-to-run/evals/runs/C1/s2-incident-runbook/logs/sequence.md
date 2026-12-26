%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  IncidentRunbook->>Person: PageOnCall: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, rediagnosisReason)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, severity
  IncidentRunbook->>Person: PageBackup: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>Person: Decide: asks decision
  Person-->>IncidentRunbook: answers decision
  IncidentRunbook->>Person: Mitigate: asks mitigation
  Person-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>Person: ConfirmService: asks confirmation
  Person-->>IncidentRunbook: answers confirmation
  IncidentRunbook->>IncidentRunbook_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, DraftPostmortem_rounds
  Note over IncidentRunbook: again: PageOnCall —expired→ PageBackup
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Diagnose
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: CheckSeverity —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmService —confirmed→ DraftPostmortem
  Note over IncidentRunbook: again: ConfirmService —notBack→ Mitigate
