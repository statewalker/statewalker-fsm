%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>Person: GiveBrief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (audience, comments, questionCount, questions, sections, subject, title)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, sections, title
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+ReportSection: WriteSections spawns ReportSection (subject, audience, id, question, heading, bullets, change, currentText)
      ReportSection->>ReportSection_agent: DraftSection (section.md, audience, bullets, change, currentText, heading, question, subject)
      ReportSection_agent-->>ReportSection: section.md, DraftSection_rounds, fixes
      ReportSection->>ReportSection_agent: ReviewSection (section.md, audience, bullets, change, heading, question)
      ReportSection_agent-->>ReportSection: ReviewSection_rounds, notes, reviewedText
      ReportSection->>Shared: KeepSection writes sections/*.md
      ReportSection->>Shared: KeepSection writes notes/*.md
      ReportSection->>ReportSection_agent: ReviseSection (section.md, audience, bullets, change, fixes, heading, notes, question, reviewedText, subject)
      ReportSection_agent-->>ReportSection: section.md, ReviseSection_rounds, fixes
      Note over ReportSection: again: CheckRounds —roundsUsed→ KeepSection
      Note over ReportSection: again: ReviseSection —revised→ ReviewSection
    ReportSection-->>-TechnicalReport: failed | accepted | acceptedWithNotes (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteFrame (body.md, conclusion.md, introduction.md, audience, questions, subject, title)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, WriteFrame_rounds
  Shared-->>TechnicalReport: ComposeReport reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveOutline —sentBack→ ProposeOutline
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
