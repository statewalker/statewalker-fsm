%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant WriteSection as WriteSection
  participant WriteSection_agent as WriteSection agent
  TechnicalReport->>Person: Brief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: ProposeOutline (audience, outline, outlineComments, questions, subject, title)
  TechnicalReport_agent-->>TechnicalReport: ProposeOutline_rounds, outline, sections, title
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+WriteSection: WriteSections spawns WriteSection (subject, audience, id, question, heading, points, currentText, requestedChange)
      WriteSection->>WriteSection_agent: DraftSection (section.md, audience, currentText, heading, points, question, requestedChange, subject)
      WriteSection_agent-->>WriteSection: section.md, DraftSection_rounds, fixRounds
      WriteSection->>WriteSection_agent: CheckSection (section.md, audience, heading, points, question, requestedChange, subject)
      WriteSection_agent-->>WriteSection: CheckSection_rounds, checkedText, notes
      WriteSection->>Shared: PublishSection writes sections/*.md
      WriteSection->>Shared: PublishSection writes notes/*.md
      WriteSection->>WriteSection_agent: ReviseSection (section.md, audience, checkedText, fixRounds, heading, notes, points, question, requestedChange, subject)
      WriteSection_agent-->>WriteSection: section.md, ReviseSection_rounds, fixRounds
      Note over WriteSection: again: DecideRound —roundsSpent→ PublishSection
      Note over WriteSection: again: ReviseSection —revised→ CheckSection
    WriteSection-->>-TechnicalReport: failed | accepted | acceptedAsIs (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteFraming (body.md, audience, subject, title)
  TechnicalReport_agent-->>TechnicalReport: WriteFraming_rounds, conclusion, introduction
  Shared-->>TechnicalReport: ComposeReport reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveOutline —sentBack→ ProposeOutline
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
