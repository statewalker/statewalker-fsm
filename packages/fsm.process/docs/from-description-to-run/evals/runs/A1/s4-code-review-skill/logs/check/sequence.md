```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor Person
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commit, commits, diffCommand, problem, status
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  CodeReview->>CodeReview_agent: FindSpec (spec.md, fixedPoint, repo, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, axes, spec, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, conventional, standards
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  loop each item of vars.axes
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standards, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, standards)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, standardsFindings, total, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, spec)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, specFindings, total, worst
      AxisReview->>Shared: Publish writes reviews/*.md
      AxisReview->>Shared: Publish writes reviews/*.summary.txt
      AxisReview->>Shared: RecordLoss writes reviews/*.md
      AxisReview->>Shared: RecordLoss writes reviews/*.summary.txt
      Note over AxisReview: again: ReviewStandards —failed→ RecordLoss
      Note over AxisReview: again: ReviewSpec —reviewed→ Publish
      Note over AxisReview: again: ReviewSpec —checkFailed→ RecordLoss
      Note over AxisReview: again: ReviewSpec —failed→ RecordLoss
    AxisReview-->>-CodeReview: published | notDone (Review joins)
  end
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/spec.summary.txt
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.summary.txt
  Note over CodeReview: again: AskFixedPoint —given→ PinFixedPoint
  Note over CodeReview: again: AskSpec —specNamed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
```
