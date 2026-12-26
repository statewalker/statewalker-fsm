```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor role_requester as requester
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  Report->>role_requester: Brief: asks brief
  role_requester-->>Report: answers brief
  Report->>Report_agent: Outline (audience, comment, questions, sections, subject, title)
  Report_agent-->>Report: Outline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks outline
  role_requester-->>Report: answers outline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+ReportSection: Sections spawns ReportSection (id, title, subject, audience, heading, question, points, changes, previous, maxFixRounds)
      ReportSection->>ReportSection_agent: Draft (section.md, notes)
      ReportSection_agent-->>ReportSection: section.md, Draft_rounds, verdict
      ReportSection->>ReportSection_agent: Review (section.md, fixRounds)
      ReportSection_agent-->>ReportSection: Review_rounds, fixRounds, notes, remaining, verdict
      ReportSection->>Shared: Publish writes sections/*.md
      ReportSection->>Shared: Publish writes notes/*.json
      Note over ReportSection: again: Review —acceptedAsIs→ Publish
      Note over ReportSection: again: Review —fix→ Draft
    ReportSection-->>-Report: checkFailed | failed | published (Sections joins)
  end
  Shared-->>Report: Collect reads sections/*.md
  Report->>Report_agent: Introduce (body.md, conclusion.md, introduction.md, audience, questions, subject, title)
  Report_agent-->>Report: conclusion.md, introduction.md, Introduce_rounds
  Shared-->>Report: Assemble reads notes/*.json
  Report->>role_requester: Approve: asks report
  role_requester-->>Report: answers report
  Note over Report: again: ApproveOutline —sentBack→ Outline
  Note over Report: again: Approve —changesAsked→ Sections
```
