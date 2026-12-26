```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor Person
  participant IncidentRunbook_agent as IncidentRunbook agent
  IncidentRunbook->>Person: PagePrimary: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, correction)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, services, severity
  IncidentRunbook->>Person: PageBackup: asks page
  Person-->>IncidentRunbook: answers page
  IncidentRunbook->>Person: Decide: asks decision
  Person-->>IncidentRunbook: answers decision
  IncidentRunbook->>Person: Mitigate: asks record
  Person-->>IncidentRunbook: answers record
  IncidentRunbook->>Person: ConfirmByCommander: asks back
  Person-->>IncidentRunbook: answers back
  IncidentRunbook->>Person: ConfirmByEngineer: asks back
  Person-->>IncidentRunbook: answers back
  IncidentRunbook->>IncidentRunbook_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigation)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, Postmortem_rounds, postmortem
  Note over IncidentRunbook: again: PagePrimary —expired→ PageBackup
  Note over IncidentRunbook: again: Diagnose —failed→ Escalate
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Diagnose
  Note over IncidentRunbook: again: PageBackup —passed→ Escalate
  Note over IncidentRunbook: again: PageBackup —expired→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: Decide —declined→ Escalate
  Note over IncidentRunbook: again: Mitigate —declined→ Escalate
  Note over IncidentRunbook: again: ConfirmByCommander —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmByCommander —declined→ Escalate
  Note over IncidentRunbook: again: ConfirmByEngineer —confirmed→ PostmortemDue
  Note over IncidentRunbook: again: ConfirmByEngineer —notBack→ Mitigate
  Note over IncidentRunbook: again: ConfirmByEngineer —declined→ Escalate
  Note over IncidentRunbook: again: Postmortem —written→ Close
  Note over IncidentRunbook: again: Postmortem —checkFailed→ Close
  Note over IncidentRunbook: again: Postmortem —failed→ Close
```
