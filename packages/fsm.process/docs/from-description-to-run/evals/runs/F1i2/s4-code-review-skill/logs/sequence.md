```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  actor Person
  participant Shared as Run's shared data
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  Note over CodeReview: PinFixedPoint
  CodeReview->>CodeReview_agent: CheckFixedPoint (ref, repository)
  CodeReview_agent-->>CodeReview: CheckFixedPoint_rounds, commits, diffCommand, diffStatus, resolvedSha
  CodeReview->>role_user: AskFixedPoint: asks askFixedPoint
  role_user-->>CodeReview: answers askFixedPoint
  Note over CodeReview: again: AskFixedPoint —named→ CheckFixedPoint
  Note over CodeReview: FindSpec
  CodeReview->>CodeReview_agent: SearchSpec (commits, repository, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: SearchSpec_rounds, candidate, failedFetches, references, spec, specPathUnreadable
  CodeReview->>Person: TellSetup: asks tellSetup
  Person-->>CodeReview: answers tellSetup
  CodeReview->>Person: AskSpec: asks askSpec
  Person-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: ReadUserSpec (failedFetches, repository, trackerDoc, userLocation)
  CodeReview_agent-->>CodeReview: ReadUserSpec_rounds, problem, spec, userCandidate, userSpecProblem
  Note over CodeReview: again: TellSetup —told→ SearchSpec
  Note over CodeReview: again: ReadUserSpec —unreadable→ AskSpec
  Note over CodeReview: ReviewAxes
  CodeReview->>CodeReview_agent: ListStandards (repository)
  CodeReview_agent-->>CodeReview: ListStandards_rounds, namedFiles, retried, standards
  Shared-->>CodeReview: ReviewInParallel reads reviews/*.md
  Shared-->>CodeReview: ReviewInParallel reads reviews/spec.md
  Shared-->>CodeReview: ReviewInParallel reads reviews/standards.md
  loop each item of vars.spec.status == "found" ? ["standards", "spec"] : ["standards"]
    CodeReview->>+AxisReview: ReviewInParallel spawns AxisReview (axis, repository, diffCommand, commits, standards, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (review.md, commits, diffCommand, repository, standards)
      AxisReview_agent-->>AxisReview: review.md, ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (review.md, commits, diffCommand, repository, spec)
      AxisReview_agent-->>AxisReview: review.md, ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reviews/*.summary.txt
      AxisReview->>Shared: Publish writes reviews/*.md
      Note over AxisReview: again: ReviewStandards —failed→ NoReport
      Note over AxisReview: again: ReviewSpec —reviewed→ Publish
      Note over AxisReview: again: ReviewSpec —noReport→ NoReport
      Note over AxisReview: again: ReviewSpec —failed→ NoReport
    AxisReview-->>-CodeReview: published | unreported (ReviewInParallel joins)
  end
  Shared-->>CodeReview: WriteReport reads reviews/spec.md
  Shared-->>CodeReview: WriteReport reads reviews/spec.summary.txt
  Shared-->>CodeReview: WriteReport reads reviews/standards.md
  Shared-->>CodeReview: WriteReport reads reviews/standards.summary.txt
  Note over CodeReview: again: ReviewInParallel —incomplete→ WriteReport
```
