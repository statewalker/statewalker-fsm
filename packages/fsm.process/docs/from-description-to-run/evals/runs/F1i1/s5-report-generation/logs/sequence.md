```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  actor role_requester as requester
  Note over TechnicalReport: PlanReport
  TechnicalReport->>Person: AskBrief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: DraftOutline (brief, comments, outline)
  TechnicalReport_agent-->>TechnicalReport: DraftOutline_rounds, outline
  TechnicalReport->>Person: ApproveOutline: asks review
  Person-->>TechnicalReport: answers review
  Note over TechnicalReport: again: ApproveOutline —sentBack→ DraftOutline
  Note over TechnicalReport: WriteReport
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (id, question, heading, bullets, subject, audience, maxFixRounds, changes, previous)
      ReportSection->>ReportSection_agent: Draft (section.md, audience, bullets, changes, fixRounds, fixes, heading, previous, question, subject)
      ReportSection_agent-->>ReportSection: section.md, Draft_rounds, fixRounds
      ReportSection->>ReportSection_agent: Review (section.md, audience, bullets, changes, fixRounds, heading)
      ReportSection_agent-->>ReportSection: Review_rounds, fixRounds, fixes, notes, verdict
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Review —fixRequested→ Draft
      Note over ReportSection: again: Review —capped→ Publish
    ReportSection-->>-TechnicalReport: checkFailed | failed | published (Sections joins)
  end
  Shared-->>TechnicalReport: Collect reads notes/*.md
  Shared-->>TechnicalReport: Collect reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (body.md, conclusion.md, introduction.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Frame_rounds
  TechnicalReport->>role_requester: Approve: asks approval
  role_requester-->>TechnicalReport: answers approval
  Note over TechnicalReport: again: Approve —changesRequested→ Sections
```
