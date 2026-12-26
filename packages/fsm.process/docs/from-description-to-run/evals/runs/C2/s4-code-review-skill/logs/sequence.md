%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor Person
  participant Shared as Run's shared data
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, diffCommand, message, resolved
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  CodeReview->>CodeReview_agent: FindSpec (commits, fixedPoint, namedSpec, repo, specPath, tracker)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, spec, specNote, specSource, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, mandatory, standardsFiles
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  Shared-->>CodeReview: ReviewBothAxes reads reviews/spec.md
  Shared-->>CodeReview: ReviewBothAxes reads reviews/standards.md
  loop each item of constants.axes
    CodeReview->>+AxisReview: ReviewBothAxes spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standardsFiles)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds
      AxisReview->>Shared: PublishReport writes reviews/*.md
      Note over AxisReview: again: ReviewStandards —failed→ NoReport
      Note over AxisReview: again: ReviewSpec —specReported→ PublishReport
      Note over AxisReview: again: ReviewSpec —checkFailed→ NoReport
      Note over AxisReview: again: ReviewSpec —failed→ NoReport
      Note over AxisReview: again: PublishReport —failed→ NoReport
    AxisReview-->>-CodeReview: published | unreported (ReviewBothAxes joins)
  end
  CodeReview->>CodeReview_agent: NameWorstIssues (specCount, specReport, specStatus, standardsCount, standardsReport, standardsStatus)
  CodeReview_agent-->>CodeReview: NameWorstIssues_rounds, specWorst, standardsWorst
  Note over CodeReview: again: AskFixedPoint —supplied→ PinFixedPoint
  Note over CodeReview: again: AskSpec —specNamed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
