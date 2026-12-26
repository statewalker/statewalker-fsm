```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>Person: Brief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: Outline (audience, outlineComments, questions, sections, subject, title)
  TechnicalReport_agent-->>TechnicalReport: Outline_rounds, sections, title
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Shared-->>TechnicalReport: Sections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+ReportSection: Sections spawns ReportSection (subject, audience, id, question, heading, points, request, previous, maxFixRounds)
      ReportSection->>ReportSection_agent: Write (section.md, fixRounds, notes)
      ReportSection_agent-->>ReportSection: section.md, Write_rounds, fixRounds, verdict
      ReportSection->>ReportSection_agent: Review (section.md, fixRounds)
      ReportSection_agent-->>ReportSection: Review_rounds, fixRounds, notes, verdict
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.md
      Note over ReportSection: again: Review —acceptedAsIs→ Publish
      Note over ReportSection: again: Review —fixesAsked→ Write
    ReportSection-->>-TechnicalReport: checkFailed | failed | published (Sections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: Join reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Frame (body.md, conclusion.md, introduction.md, audience, subject, title)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, Frame_rounds
  Shared-->>TechnicalReport: Compose reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveOutline —sentBack→ Outline
  Note over TechnicalReport: again: ApproveReport —changesAsked→ Sections
```
