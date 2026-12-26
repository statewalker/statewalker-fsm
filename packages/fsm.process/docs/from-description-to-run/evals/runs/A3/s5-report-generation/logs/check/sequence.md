```mermaid
%% TechReport
sequenceDiagram
  participant TechReport as TechReport
  actor role_requester as requester
  participant TechReport_agent as TechReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechReport->>role_requester: Brief: asks brief
  role_requester-->>TechReport: answers brief
  TechReport->>TechReport_agent: Outline (audience, outlineComments, questions, sections, subject, title)
  TechReport_agent-->>TechReport: Outline_rounds, sections, title
  TechReport->>role_requester: ApproveOutline: asks outline
  role_requester-->>TechReport: answers outline
  Shared-->>TechReport: Sections reads sections/*.md
  loop each item of vars.sections
    TechReport->>+ReportSection: Sections spawns ReportSection (id, question, heading, points, subject, audience, outlineComments, changes, previous, maxFixRounds)
      ReportSection->>ReportSection_agent: Write (section.md, changes, fixRounds, notes, previous)
      ReportSection_agent-->>ReportSection: section.md, Write_rounds, fixRounds, verdict
      ReportSection->>ReportSection_agent: Review (section.md, fixRounds)
      ReportSection_agent-->>ReportSection: Review_rounds, fixRounds, notes, remaining, verdict
      ReportSection->>Shared: Publish writes notes/*.md
      ReportSection->>Shared: Publish writes sections/*.md
      Note over ReportSection: again: Review —acceptedAsIs→ Publish
      Note over ReportSection: again: Review —fixesListed→ Write
    ReportSection-->>-TechReport: checkFailed | failed | published (Sections joins)
  end
  Shared-->>TechReport: JoinSections reads sections/*.md
  TechReport->>TechReport_agent: Introduce (body.md, conclusion.md, introduction.md, audience, outlineComments, subject, title)
  TechReport_agent-->>TechReport: conclusion.md, introduction.md, Introduce_rounds
  Shared-->>TechReport: Assemble reads notes/*.md
  TechReport->>role_requester: ApproveReport: asks report
  role_requester-->>TechReport: answers report
  Note over TechReport: again: ApproveOutline —outlineSentBack→ Outline
  Note over TechReport: again: ApproveReport —changesAsked→ Sections
```
