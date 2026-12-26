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
  TechnicalReport->>TechnicalReport_agent: Propose (brief, comment, outline)
  TechnicalReport_agent-->>TechnicalReport: Propose_rounds, outline
  TechnicalReport->>role_requester: Review: asks review
  role_requester-->>TechnicalReport: answers review
  Note over TechnicalReport: ProduceReport
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (id, title, subject, audience, question, heading, points, previous, comment)
      ReportSection->>ReportSection_agent: Draft (section.md, audience, comment, heading, points, previous, question, subject, title)
      ReportSection_agent-->>ReportSection: section.md, Draft_rounds, fixes
      ReportSection->>ReportSection_agent: Review (section.md, audience, comment, fixes, heading, points)
      ReportSection_agent-->>ReportSection: Review_rounds, fixes, notes, remaining, verdict
      ReportSection->>Shared: Publish writes notes/*.md
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>ReportSection_agent: Revise (section.md, audience, comment, heading, notes, points)
      ReportSection_agent-->>ReportSection: section.md, Revise_rounds
      Note over ReportSection: again: Review —acceptedAsIs→ Publish
      Note over ReportSection: again: Revise —revised→ Review
    ReportSection-->>-TechnicalReport: checkFailed | published (Sections joins)
  end
  Shared-->>TechnicalReport: Gather reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (sections.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: Frame_rounds, conclusion, introduction
  Shared-->>TechnicalReport: Assemble reads notes/*.md
  TechnicalReport->>role_requester: Approve: asks review
  role_requester-->>TechnicalReport: answers review
  Note over TechnicalReport: again: Approve —changesAsked→ Sections
  Note over TechnicalReport: again: Review —sentBack→ Propose
```
