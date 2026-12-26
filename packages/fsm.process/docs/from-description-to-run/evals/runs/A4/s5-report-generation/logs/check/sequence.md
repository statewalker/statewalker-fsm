```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor role_requester as requester
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  Report->>role_requester: Brief: asks brief
  role_requester-->>Report: answers brief
  Report->>Report_agent: Outline (audience, outlineComments, questions, sections, subject, title)
  Report_agent-->>Report: Outline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks outline
  role_requester-->>Report: answers outline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (id, subject, audience, question, heading, points, outlineComments, changes, previous, maxFixRounds)
      Section->>Section_agent: Draft (section.md, changes, fixes, previous)
      Section_agent-->>Section: section.md, Draft_rounds, notes, verdict
      Section->>Section_agent: Review (section.md, audience, fixRounds, points)
      Section_agent-->>Section: Review_rounds, fixRounds, fixes, notes, remaining, verdict
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixesAsked→ Draft
    Section-->>-Report: checkFailed | failed | published (Sections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Frame (body.md, conclusion.md, introduction.md, audience, outlineComments, questions, subject)
  Report_agent-->>Report: conclusion.md, introduction.md, Frame_rounds
  Shared-->>Report: Compose reads notes/*.md
  Report->>role_requester: ApproveReport: asks report
  role_requester-->>Report: answers report
  Note over Report: again: ApproveOutline —outlineSentBack→ Outline
  Note over Report: again: ApproveReport —changesAsked→ Sections
```
