%% Report
sequenceDiagram
  participant Report as Report
  actor Person
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  Report->>Person: Brief: asks brief
  Person-->>Report: answers brief
  Note over Report: Outline
  Report->>Report_agent: ProposeOutline (brief, comments, outline)
  Report_agent-->>Report: ProposeOutline_rounds, outline
  Report->>Person: ApproveOutline: asks outline
  Person-->>Report: answers outline
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    Report->>+Section: WriteSections spawns Section (id, heading, question, bullets, subject, audience, currentText, request)
      Section->>Section_agent: WriteSection (section.md, audience, bullets, currentText, fixRounds, heading, notes, question, request, subject, writtenText)
      Section_agent-->>Section: section.md, WriteSection_rounds, fixRounds, writtenText
      Section->>Section_agent: ReviewSection (section.md, audience, bullets, fixRounds, heading, question, request, subject)
      Section_agent-->>Section: ReviewSection_rounds, notes, verdict
      Section->>Shared: KeepSection writes sections/*.md
      Section->>Shared: KeepSection writes notes/*.md
      Note over Section: again: ReviewSection —fixesAsked→ WriteSection
      Note over Section: again: ReviewSection —roundsSpent→ KeepSection
    Section-->>-Report: failed | accepted (WriteSections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Introduce (conclusion.md, introduction.md, sections.md, brief, outline)
  Report_agent-->>Report: conclusion.md, introduction.md, Introduce_rounds
  Shared-->>Report: ComposeReport reads notes/*.md
  Report->>Person: ApproveReport: asks report
  Person-->>Report: answers report
  Note over Report: again: ApproveReport —changesAsked→ WriteSections
