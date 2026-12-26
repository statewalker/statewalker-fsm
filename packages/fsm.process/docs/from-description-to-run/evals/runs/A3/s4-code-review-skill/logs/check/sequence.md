```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  actor role_user as user
  participant CodeReview_agent as CodeReview agent
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>role_user: AskFixedPoint: asks point
  role_user-->>CodeReview: answers point
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, diffCommand, problem, resolved
  CodeReview->>CodeReview_agent: FindSpec (commits, fixedPoint, repo, specHint, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, specRef, specText, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, standards, wellKnown
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  loop each item of ["standards", "spec"].filter(a, a == "standards" || vars.specRef != "")
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, diffCommand, commits, sources, sourceText)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes summaries/*.md
      Note over AxisReview: again: ReviewSpec —reviewWritten→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | published (ReviewAxes joins)
  end
  Shared-->>CodeReview: Aggregate reads reports/spec.md
  Shared-->>CodeReview: Aggregate reads reports/standards.md
  Shared-->>CodeReview: Aggregate reads summaries/spec.md
  Shared-->>CodeReview: Aggregate reads summaries/standards.md
  Note over CodeReview: again: AskFixedPoint —pointNamed→ PinFixedPoint
  Note over CodeReview: again: AskSpec —specNamed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
```
