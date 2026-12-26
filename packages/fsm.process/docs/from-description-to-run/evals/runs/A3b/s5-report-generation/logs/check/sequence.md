```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor role_requester as requester
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>role_requester: Brief: asks brief
  role_requester-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: Outline (audience, comments, outline, questionCount, questions, subject)
  TechnicalReport_agent-->>TechnicalReport: Outline_rounds, outline, sections, title
  TechnicalReport->>role_requester: ApproveOutline: asks review
  role_requester-->>TechnicalReport: answers review
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (number, heading, question, points, subject, audience, comments, changes, previous, maxFixRounds)
      ReportSection->>ReportSection_agent: Write (section.md, fixes)
      ReportSection_agent-->>ReportSection: section.md, Write_rounds, notes
      ReportSection->>ReportSection_agent: Review (section.md, fixRounds, fixes)
      ReportSection_agent-->>ReportSection: Review_rounds, fixRounds, fixes, notes
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Write —failed→ GiveUp
      Note over ReportSection: again: Review —acceptedAsIs→ Publish
      Note over ReportSection: again: Review —fixesAsked→ Write
      Note over ReportSection: again: Review —checkFailed→ GiveUp
      Note over ReportSection: again: Review —failed→ GiveUp
    ReportSection-->>-TechnicalReport: published | unwritten (Sections joins)
  end
  Note over TechnicalReport: Assembly
  Shared-->>TechnicalReport: Gather reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (body.md, conclusion.md, introduction.md)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Frame_rounds
  Shared-->>TechnicalReport: Compose reads notes/*.md
  TechnicalReport->>role_requester: FinalApproval: asks final
  role_requester-->>TechnicalReport: answers final
  Note over TechnicalReport: again: ApproveOutline —sentBack→ Outline
  Note over TechnicalReport: again: FinalApproval —changesAsked→ Sections
```
