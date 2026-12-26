```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  Note over CodeReview: FixedPoint
  CodeReview->>CodeReview_agent: Pin (diffCommand, point, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, changedFiles, commit, commits, status
  CodeReview->>role_user: AskPoint: asks point
  role_user-->>CodeReview: answers point
  Note over CodeReview: again: AskPoint —pointNamed→ Pin
  Note over CodeReview: Sources
  CodeReview->>CodeReview_agent: FindSpec (spec.md, point, repo, specHint, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, spec, specRef, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, mustList, standards
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
  loop each item of vars.spec == "" ? ["standards"] : ["standards", "spec"]
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standards, spec, specRef)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, standardsFindings, total, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, spec, specRef)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, specFindings, total, worst
      AxisReview->>Shared: Publish writes axes/*.md
      AxisReview->>Shared: Publish writes axes/*-summary.txt
      Note over AxisReview: again: ReviewSpec —specReviewed→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | published (Review joins)
  end
  Shared-->>CodeReview: Report reads axes/spec-summary.txt
  Shared-->>CodeReview: Report reads axes/spec.md
  Shared-->>CodeReview: Report reads axes/standards-summary.txt
  Shared-->>CodeReview: Report reads axes/standards.md
```
