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
  Note over TechnicalReport: Outline
  TechnicalReport->>Person: GiveBrief: asks giveBrief
  Person-->>TechnicalReport: answers giveBrief
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (brief, outline, outlineComments)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, outline
  TechnicalReport->>Person: ReviewOutline: asks reviewOutline
  Person-->>TechnicalReport: answers reviewOutline
  Note over TechnicalReport: again: ReviewOutline —outlineSentBack→ ProposeOutline
  Note over TechnicalReport: Report
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (subject, audience, id, question, heading, points, comment, previous)
      ReportSection->>ReportSection_agent: Write (section.md, fixes, notes)
      ReportSection_agent-->>ReportSection: section.md, Write_rounds
      ReportSection->>ReportSection_agent: Review (section.md, fixes)
      ReportSection_agent-->>ReportSection: Review_rounds, fixes, notes, remaining
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Review —fixesAsked→ Write
      Note over ReportSection: again: Review —capped→ Publish
    ReportSection-->>-TechnicalReport: failed | checkFailed | published (Sections joins)
  end
  Shared-->>TechnicalReport: Join reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (body.md, conclusion.md, introduction.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Frame_rounds
  Shared-->>TechnicalReport: Assemble reads notes/*.md
  TechnicalReport->>role_requester: Approve: asks approve
  role_requester-->>TechnicalReport: answers approve
  Note over TechnicalReport: again: Approve —changesAsked→ Sections
```
