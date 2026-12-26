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
  Note over TechnicalReport: AgreeOutline
  TechnicalReport->>TechnicalReport_agent: Outline (brief, comments, outline)
  TechnicalReport_agent-->>TechnicalReport: Outline_rounds, outline
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Note over TechnicalReport: again: ApproveOutline —sentBack→ Outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: WriteSections spawns ReportSection (id, section, audience, currentText, changeRequest)
      ReportSection->>ReportSection_agent: DraftSection (section.md, audience, changeRequest, currentText, section)
      ReportSection_agent-->>ReportSection: section.md, DraftSection_rounds
      Note over ReportSection: ReviewAndFix
      ReportSection->>ReportSection_agent: ReviewSection (section.md, audience, changeRequest, section)
      ReportSection_agent-->>ReportSection: ReviewSection_rounds, fixes, remaining, reviewed
      ReportSection->>ReportSection_agent: ReviseSection (section.md, audience, changeRequest, fixes, reviewed, rounds, section)
      ReportSection_agent-->>ReportSection: section.md, ReviseSection_rounds, rounds
      Note over ReportSection: again: ReviseSection —revised→ ReviewSection
      ReportSection->>Shared: KeepSection writes sections/*.md
      ReportSection->>Shared: KeepSection writes notes/*.md
      Note over ReportSection: again: ReviewAndFix —roundsSpent→ KeepSection
    ReportSection-->>-TechnicalReport: failed | accepted | acceptedWithNotes (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteIntroAndConclusion (body.md, conclusion.md, introduction.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, WriteIntroAndConclusion_rounds
  Shared-->>TechnicalReport: JoinReport reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
