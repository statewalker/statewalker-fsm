```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>CodeReview_agent: PinPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinPoint_rounds, changedFiles, commits, diffCommand, problem, sha
  CodeReview->>role_user: AskPoint: asks point
  role_user-->>CodeReview: answers point
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, fixedPoint, repo, specAnswer, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, spec, specFrom, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, named, standards
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  loop each item of vars.spec == "" ? ["standards"] : ["standards", "spec"]
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standards, spec, specFrom)
      AxisReview->>AxisReview_agent: StandardsReview (report.md, commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: report.md, StandardsReview_rounds, count, standardsFindings, worst
      AxisReview->>AxisReview_agent: SpecReview (report.md, commits, diffCommand, repo, spec, specFrom)
      AxisReview_agent-->>AxisReview: report.md, SpecReview_rounds, count, specFindings, worst
      AxisReview->>Shared: Publish writes reviews/*.md
      AxisReview->>Shared: Publish writes reviews/*.summary.txt
      Note over AxisReview: again: SpecReview —specReviewed→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | reported (Review joins)
  end
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/spec.summary.txt
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.summary.txt
  Note over CodeReview: again: AskPoint —pointNamed→ PinPoint
  Note over CodeReview: again: AskSpec —specNamed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
```
