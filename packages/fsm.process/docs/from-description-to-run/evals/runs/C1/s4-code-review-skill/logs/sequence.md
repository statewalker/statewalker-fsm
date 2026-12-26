%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor Person
  participant Shared as Run's shared data
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, diffCommand, notice, resolvedTo
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  CodeReview->>CodeReview_agent: FindSpec (commits, fixedPoint, repo, specAnswer, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, hasSpec, specLocation, specText, specTried, tried
  CodeReview->>CodeReview_agent: ListStandards (repo)
  CodeReview_agent-->>CodeReview: ListStandards_rounds, named, standards
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  Shared-->>CodeReview: Review reads reviews/spec.md
  Shared-->>CodeReview: Review reads reviews/standards.md
  loop each item of vars.hasSpec ? ["standards", "spec"] : ["standards"]
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standards, specLocation, specText)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: report.md
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, specLocation, specText)
      AxisReview_agent-->>AxisReview: report.md
      AxisReview->>Shared: PublishReport writes reviews/*.md
      Note over AxisReview: again: ReviewSpec —specReported→ PublishReport
      Note over AxisReview: again: ReviewSpec —failed→ EndWithoutReport
    AxisReview-->>-CodeReview: published | notReported (Review joins)
  end
  CodeReview->>CodeReview_agent: Aggregate (specReport, standardsReport)
  CodeReview_agent-->>CodeReview: Aggregate_rounds, specFindings, specWorst, standardsFindings, standardsWorst
  Note over CodeReview: again: AskFixedPoint —fixedPointSupplied→ PinFixedPoint
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ ListStandards
