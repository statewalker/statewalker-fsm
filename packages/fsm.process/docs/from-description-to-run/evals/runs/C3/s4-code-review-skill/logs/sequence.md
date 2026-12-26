%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor Person
  participant Shared as Run's shared data
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  Note over CodeReview: Preconditions
  CodeReview->>CodeReview_agent: PinFixedPoint (diffCommand, point, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, notice, resolvedSha
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  Note over CodeReview: again: AskFixedPoint —answered→ PinFixedPoint
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (commits, repo, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, spec, tried, unfetchedIssues, unreadablePlace
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  CodeReview->>CodeReview_agent: ReadSpec (repo, specPlace, trackerDoc)
  CodeReview_agent-->>CodeReview: ReadSpec_rounds, spec, unreadablePlace
  Note over CodeReview: again: ReadSpec —specUnreadable→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedFiles, standardsSources
  Shared-->>CodeReview: ReviewAxes reads reviews/spec.md
  Shared-->>CodeReview: ReviewAxes reads reviews/standards.md
  loop each item of vars.spec == '' ? ['standards'] : ['standards', 'spec']
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, diffCommand, commits, standardsSources, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standardsSources)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds
      AxisReview->>Shared: Publish writes reviews/*.md
      Note over AxisReview: again: ReviewSpec —specReported→ Publish
      Note over AxisReview: again: ReviewSpec —failed→ NoReport
    AxisReview-->>-CodeReview: reported | notDone (ReviewAxes joins)
  end
  Note over CodeReview: Aggregate
  CodeReview->>CodeReview_agent: PickWorst (specReport, standardsReport)
  CodeReview_agent-->>CodeReview: PickWorst_rounds, specCount, standardsCount, worstSpec, worstStandards
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: SpecSource —declined→ FindStandards
