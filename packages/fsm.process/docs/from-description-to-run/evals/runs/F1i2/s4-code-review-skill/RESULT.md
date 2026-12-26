# Result

## Summary

The library in `processes/` runs a two-axis review of the diff between `HEAD` and a fixed point, and writes `report.md` with separate `## Standards` and `## Spec` sections. It has two processes:

- `CodeReview` (root): pins the fixed point, finds the spec, lists the standards files, runs the reviews in parallel and writes the report.
- `AxisReview` (child): reviews the diff on one axis and publishes that report to the run's shared data.

The mapping from the source is in `MAPPING.md`; its lint prints `MAPPING.md: ok` (`logs/mapping.txt`).

**The main route has not been run.** The generated paths that pass cover only the three early ends. No path reaches `reported`, so spec search, the parallel reviews and report writing are unrun.

## Verification

From `logs/check/summary.txt`:

```
static: ok, 4 warning(s) (2 processes, 21/21 states reached, 8 ends witnessed; 16 table leaves, 11562 cases; 21 reads checked)
paths: 4 generated for CodeReview (4 pass, 0 fail), 17 not generated; ends 3/4, decision branches 6/20
```

There are no `ERROR` lines. The `warn` lines:

```
warn  DATA  READ BEFORE WRITE AxisReview/Publish file:/review.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Route:standards ReviewStandards:reviewed)
```
`Publish` reads `review.md`, which `ReviewStandards`/`ReviewSpec` declare `required: false`. The `reviewed` rule demands a non-empty file, which the static check does not count as a guard.

```
warn  DATA  READ BEFORE WRITE AxisReview/Publish findings: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Route:standards ReviewStandards:reviewed)
```
`Publish` reads `findings`, also an optional output. The `reviewed` rule demands `has(outputs.findings)`.

```
warn  DATA  READ BEFORE WRITE CodeReview/SearchSpec commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: TakeFixedPoint:given CheckFixedPoint:pinned CheckTracker:provided)
```
`SearchSpec` reads `commits`, optional in `PinFixedPoint` because the other ends leave it unset. The `pinned` rule demands `has(outputs.commits)`.

```
warn  DATA  READ BEFORE WRITE CodeReview/ReviewInParallel commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: TakeFixedPoint:given CheckFixedPoint:pinned CheckTracker:provided SearchSpec:specSettled ListStandards:listed)
```
`ReviewInParallel` reads the same `commits`; same reason as the line above.

What the check did not cover:

- The generator reports 17 targets as "not generated", each with the reason `CodeReview/TakeFixedPoint: the simulated data takes missing, not given (the route's earlier inputs decide it)`. That is the generator's report; I did not check it.
- The default check in the same summary lists 13 crossings of data between states that no path checks (`NEEDED`), decision branches no path takes (`BRANCH`, including `AxisReview/Route` and `CodeReview/CheckTracker`), and 30 of 37 `CodeReview` state-event pairs that no path's trace takes (`unproved`).
- Its `MAPPING.md: missing or empty` and `MAPPING.md lacks` lines date from before the mapping was written. The mapping lint was run again afterwards; the rest of the check was not.
- No run with a real agent is recorded in these logs.

## Hierarchy

`f1.json`: 5 rounds, 2 verify rounds, no unrefined or missing parts. Every part is at depth 1 with no sub-parts in `levels`.

| part | depth | sub-parts | states in the merged chart |
|---|---|---|---|
| `PinFixedPoint` | 1 | none | `TakeFixedPoint`, `AskFixedPoint`, `CheckFixedPoint` |
| `FindSpec` | 1 | none | `CheckTracker`, `TellSetup`, `SearchSpec`, `AskSpec`, `ReadUserSpec` |
| `ReviewAxes` | 1 | none | `ListStandards`, `ReviewInParallel`, `WriteReport`; child process `AxisReview` (`Route`, `ReviewStandards`, `ReviewSpec`, `Publish`, `NoReport`) |

Composites flattened because they hid no data (`merge.json` `flattened`): none.

## Restarts

- Level 0, asked by `PinFixedPoint` (round 1): add the exit `fixedPointDeclined`, because a declined fixed-point question had no exit and would be asked again. Outcome: to Revise.
- Level 0, root revision (round 2), answering `PinFixedPoint`: accepted; added the exit, its transition and end; `PinFixedPoint` contract changed and re-refined. Outcome: `FindSpec` and `ReviewAxes` kept their contracts.
- Level 0, asked by `PinFixedPoint` (round 4): make the root output `report.md` optional, because the four generated paths failed when the early ends, which write no report, became `failed`. Outcome: to Revise.
- Level 0, root revision (round 5), answering `PinFixedPoint`: accepted; `report.md` is now `required: false`; no part contract changed or re-refined. Outcome: the revision records all four paths passing on a copy with only this change, and the current summary shows them passing.

## Ambiguities

Questions and the answers used:

- **q1. If the issue tracker has not been provided, does the review stop after telling the user to run /setup-matt-pocock-skills, or continue without it?** Continue, looking for the spec in the other sources (path argument, spec files, asking the user). The text settles only the telling ("If not, tell the user to run `/setup-matt-pocock-skills`"), not stopping. Choice: the tracker feeds only the first of four spec sources and the Standards axis does not need it, so give the message once and go on.
- **q2. If a commit references an issue that cannot be fetched, what happens?** Try the next spec source, ask the user if none is found, and note the failed fetch in the report. The text gives the order and its end; treating a failed fetch as not found, and noting it in one line, is practice, not text.
- **q3. If one review sub-agent fails or returns no report, what happens?** **Assumption.** Retry it once, then report the other axis and mark this one as not completed. The text is silent; a single retry is practice. The axes are "deliberately separate", so one failing should not discard the other, and a failed review must not read as no findings or as "no spec available".

Assumptions recorded by parts: the logs hold none beyond q3 (`residue.json` records only the departure below).

Choices visible in the charts that the source does not state (my reading of the charts, not recorded by a part):

- A declined or expired fixed-point question ends the run (`fixedPointDeclined`).
- A declined or expired spec question is asked again, with no bound (`AskSpec` `unanswered`). To go on, the user has to give a location or answer that there is no spec.
- When at least one referenced issue is fetched, the fetched issues are the spec and the later sources are not tried.
- Each reviewer gets one round: an answer the check does not accept counts as no report, and the axis is started once more.

## Departures

- `CodeReview/TellSetup`: The source only tells the user to run /setup-matt-pocock-skills and goes on. A table has no notice that does not wait, so the notice is a one-choice form: the search starts once the user closes it.

## Sequence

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
