# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1571 lines) into 60 files (8239 lines). 28 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 16 pairs, 8 covering routes; CodeReview 46 pairs, 22 covering routes; 9 ms)
cases: ok (18 table leaves, 11014 cases, 24 from cases.json; 929 ms)
  warning   NO CASE CodeReview/AnyReport: reportsIn: no case makes its rule hold (when "reports/standards.md" in shared || "reports/spec.md" in shared); unproved: the witness route's data could not be built (CodeReview/FixedPointGiven: the simulated data takes unspecified, not specified (the route's earlier inputs decide it))
  unreached CodeReview/AnyReport: rule 1 (reportsIn) never holds in 3 cases
  paths-needed: 15 crossings, 14 covered, 1 no path checks; keep 2 of 29 paths: read-placed-spec-spec-not-found, real-reviewed
  NEEDED      CodeReview: parameter reportWords of AxisReview (ReviewAxes → AxisReview/ReviewStandards, AxisReview/ReviewSpec): no path checks it where it is used
  branches: 10 decision branches, 10 taken by a path
PASS       any-report-reports-in (reviewed)
PASS       ask-fixed-point-fixed-point-given-asked-again (reviewed)
PASS       ask-fixed-point-fixed-point-given (reviewed)
PASS       ask-fixed-point-fixed-point-unresolved (fixedPointUnresolved)
PASS       ask-spec-no-spec-2 (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       axis-review-end-axis-not-reviewed-axis-not-reviewed-elsewhere (reviewed)
PASS       axis-review-review-spec-axis-not-reviewed-elsewhere (reviewed)
PASS       axis-review-review-spec-no-issues (reviewed)
PASS       axis-review-review-spec-revise (reviewed)
PASS       axis-review-review-standards-no-issues (reviewed)
PASS       axis-review-review-standards-revise (reviewed)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       find-issue-no-issue-found (reviewed)
PASS       find-issue-tracker-down (reviewed)
PASS       find-spec-file-revised (reviewed)
PASS       find-standards-no-standards (reviewed)
PASS       fixed-point-unresolved (fixedPointUnresolved)
PASS       nothing-to-review (nothingToReview)
PASS       pin-revised (reviewed)
PASS       read-placed-spec-revised (reviewed)
PASS       read-placed-spec-spec-found-asked-again (reviewed)
PASS       read-placed-spec-spec-found (reviewed)
PASS       read-placed-spec-spec-not-found (reviewed)
PASS       read-placed-spec-tracker-down (reviewed)
PASS       review-failed-none (reviewFailed)
PASS       reviewed (reviewed)
AMBIGUOUS  reviewed: its checks also pass on axis-review-review-spec-revise (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  AxisReview: 3 of 16 pair(s) no path's trace takes, each on a covering route: ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 9 of 46 pair(s) no path's trace takes, each on a covering route: SpecSource/FindIssue:failed, SpecSource/FindSpecFile:failed, FindStandards:failed, ReviewAxes:childFailed, SpecSource/FindIssue:checkFailed, SpecSource/ReadPlacedSpec:failed, SpecSource/FindSpecFile:checkFailed, FindStandards:checkFailed, SpecSource/ReadPlacedSpec:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/AskFixedPoint: fixedPointRefused → the end fixedPointUnresolved: sent as fixedPointUnresolved
EVENT   CodeReview/Pin: badRef → the end fixedPointUnresolved: sent as fixedPointUnresolved
EVENT   CodeReview/Pin: diffEmpty → the end nothingToReview: sent as nothingToReview
EVENT   CodeReview/AnyReport: noReports → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/Aggregate: reportWritten → the end reviewed: sent as reviewed
EVENT   AxisReview/ReviewStandards: reviewImpossible → the end axisNotReviewed: sent as axisNotReviewed
EVENT   AxisReview/ReviewSpec: reviewImpossible → the end axisNotReviewed: sent as axisNotReviewed
EVENT   AxisReview/Publish: axisPublished → the end axisReviewed: sent as axisReviewed
```

## Findings

- owner `agent-failure:CodeReview.steps[Pin,FindIssue,FindSpecFile,ReadPlacedSpec,FindStandards].next.failed`: when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Pin (after acting on repository); FindIssue (after acting on repository, issue tracker); FindSpecFile (after acting on repository); ReadPlacedSpec (after acting on repository, issue tracker); FindStandards (after acting on repository)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `fixed-point-unresolved` | `fixedPointUnresolved` | the shortest route to the end `fixedPointUnresolved` |
| `nothing-to-review` | `nothingToReview` | the shortest route to the end `nothingToReview` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-fixed-point-fixed-point-given` | `reviewed` | `AskFixedPoint` sends `fixedPointGiven` back to `Pin` once |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `read-placed-spec-spec-found` | `reviewed` | `ReadPlacedSpec` sends `specFound` back to `FindStandards` once |
| `read-placed-spec-spec-not-found` | `reviewed` | `ReadPlacedSpec` sends `specNotFound` back to `AskSpec` twice, the second round with the same answers |
| `read-placed-spec-tracker-down` | `reviewed` | `ReadPlacedSpec` sends `trackerDown` back to `AskSpec` twice, the second round with the same answers |
| `any-report-reports-in` | `reviewed` | `AnyReport` sends `reportsIn` back to `Aggregate` once |
| `pin-revised` | `reviewed` | the check sends a malformed answer back once: `Pin`, `FindIssue`, `FindStandards` |
| `find-spec-file-revised` | `reviewed` | the check sends a malformed answer back once: `FindSpecFile` |
| `read-placed-spec-revised` | `reviewed` | the check sends a malformed answer back once: `ReadPlacedSpec` |
| `ask-fixed-point-fixed-point-unresolved` | `fixedPointUnresolved` | `AskFixedPoint` sends `fixedPointUnresolved`, declined |
| `find-issue-no-issue-found` | `reviewed` | `FindIssue` sends `noIssueFound` |
| `find-issue-tracker-down` | `reviewed` | `FindIssue` sends `trackerDown` |
| `ask-spec-no-spec-2` | `reviewed` | `AskSpec` sends `noSpec`, declined |
| `find-standards-no-standards` | `reviewed` | `FindStandards` sends `noStandards` |
| `axis-review-review-standards-no-issues` | `reviewed` | one AxisReview: `ReviewStandards` sends `noIssues`, on the route of `reviewed` |
| `axis-review-review-spec-no-issues` | `reviewed` | one AxisReview: `ReviewSpec` sends `noIssues`, on the route of `reviewed` |
| `axis-review-review-spec-axis-not-reviewed-elsewhere` | `reviewed` | one AxisReview: `ReviewSpec` sends `axisNotReviewed`, on the route of `any-report-reports-in` |
| `axis-review-end-axis-not-reviewed-axis-not-reviewed-elsewhere` | `reviewed` | one AxisReview: `EndAxisNotReviewed` sends `axisNotReviewed`, on the route of `any-report-reports-in` |
| `axis-review-review-standards-revise` | `reviewed` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-review-spec-revise` | `reviewed` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reviewed` |
| `review-failed-none` | `reviewFailed` | the shortest route to the end `reviewFailed`, with no child reaching the join |
| `ask-fixed-point-fixed-point-given-asked-again` | `reviewed` | `AskFixedPoint` sends `fixedPointGiven` back to `Pin` once; asked again first (a needed answer left blank, a cancel declined): `AskFixedPoint` (speculative) |
| `read-placed-spec-spec-found-asked-again` | `reviewed` | `ReadPlacedSpec` sends `specFound` back to `FindStandards` once; asked again first (a needed answer left blank, a cancel declined): `AskSpec` (speculative) |

Notes:
- path review-axes-child-failed dropped: not realizable by the generated data (ReviewAxes: AxisReview has no agent on its way to fail)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When the issue tracker was not provided, does the review stop once the user is told to run the setup, or go on without the tracker? | It goes on, looking for the spec in the other places. Tell the user to run `/setup-matt-pocock-skills`, skip the issue-reference lookup, then try the passed path and the spec files, and ask the user if nothing is found. Reason: the tracker is only one way to find the spec, and the Standards axis does not need it at all. The text does not say whether to stop. | assume | CodeReview: TrackerGiven sets trackerNotice and goes on; IssueLookup skips FindIssue for FindSpecFile, then AskSpec; the notice is shown in AskSpec and report.md and given at every end |
| `agent-failure:CodeReview.steps[Pin,FindSpec,FindStandards].next.failed` | when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Pin (after acting on repository); FindSpec (after acting on repository, issue tracker); FindStandards (after acting on repository) | Ending the run as failed is right for all three, with a message saying which step failed and why. No report or hand-off is needed: these steps only read the repository and tracker, no review has been produced yet, and a rerun is cheap. For Pin, the text says a bad ref or empty diff should fail there. For FindSpec and FindStandards this is practice, not text. A FindSpec failure must not be treated as 'no spec available'; finding no spec is a normal outcome handled by asking the user. | assume | CodeReview: Pin, FindIssue, FindSpecFile, ReadPlacedSpec (the former FindSpec) and FindStandards leave failed and checkFailed unrouted, so the run ends failed at that step; finding no spec stays the separate outcome specNotFound, to AskSpec |
| `trackerDown` | What happens when the tracker does not answer the fetch of a referenced issue? | Try the path and the spec files next. If nothing is found, ask the user where the spec is, and say that the referenced issue could not be fetched. Reason: the text lists the sources in an order to work through and asks the user only 'If nothing is found'. | assume | CodeReview: FindIssue.trackerDown goes to FindSpecFile, and AskSpec shows issueNotice |
| `child-failure:CodeReview/ReviewAxes.next.childFailed` | when one AxisReview child fails, what happens to the others and to CodeReview? Today the whole run fails | The other AxisReview runs to completion and CodeReview still aggregates. Its report goes under its own heading, and the failed axis gets a note under its heading saying the review failed and no report is available. The summary must not count the failed axis as zero findings. If both fail, the run fails. Reason: the two axes are deliberately independent, so one failing should not discard the other. This is practice, not text. | assume | AxisReview: a sub-agent that fails ends axisNotReviewed, so the other axis runs to completion; CodeReview: ReviewAxes routes axisMissing and childFailed to AnyReport, which goes to Aggregate when an axis has its report (the failed one gets a note and is not counted), else ends reviewFailed |
| `subAgentFails` | What happens when one of the two sub-agents fails to return a report? | The other axis is reported, with a note in place of the missing report. The note says the sub-agent failed, which is different from 'no spec available'. If both fail, the run fails. Reason: the axes are kept separate so that one does not mask the other, and a finished review is still useful on its own. | assume | AxisReview: failed, checkFailed and reviewImpossible end axisNotReviewed; CodeReview: Aggregate writes the note in place of the missing report, AnyReport ends reviewFailed when no axis has one |

## Outside systems and their fakes

- repository: The git repository under review, reached with git. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- issue tracker: The tracker holding the originating issues, reached as its tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- The message saying which lead step failed and why is the engine's own record of the failed step: A step's failed event carries no text the model can write into a cell; the run ends failed at the step, as the owner asks, and never as "no spec available". (source: "A bad ref or empty diff should fail here")
- A child process that breaks outside its sub-agent (childFailed) goes on to AnyReport without the model saying that the other child has finished: The model has no way to state that wait; every failure of a sub-agent itself ends its child normally, and the join waits for both. (source: "aggregate the reports they return")

## Assumptions and ambiguities

- A user who declines to say where the spec is counts as having none: The Standards axis can still be reviewed, as when they say there isn't one. (source: "If they say there isn't one")
- A user who gives no fixed point when asked ends the run as an unresolved fixed point: Without one there is no diff; the source names no other end for it. (source: "If they didn't specify one, ask for it.")
- A place the user gives for the spec that holds none is asked about again: Nothing was found, which is when the source asks the user. (source: "If nothing is found, ask the user where the spec is.")
- The two reports are taken verbatim, not cleaned: The source allows either, and code copies them without changing a finding. (source: "verbatim or lightly cleaned")
- Each sub-agent's fresh context is its own child process, given only its axis's inputs: A child sees nothing of the lead's or the other axis's conversation. (source: "Start every sub-agent with a fresh context window.")

## Out of scope

- When the skill is offered ("review since X", a branch, a PR): It says when to start the process, not what the process does. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes")
- The section Why two axes and its two examples: It is the reason for keeping the axes apart, which the two children and the unmerged report carry; it asks for no work. (source: "Reporting them separately stops one axis from masking the other.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | review lead | small | low | `pinned`, `badRef`, `diffEmpty` |
| `CodeReview/FindIssue` | review lead | small | medium | `specFound`, `noIssueFound`, `trackerDown` |
| `CodeReview/FindSpecFile` | review lead | small | medium | `specFound`, `specNotFound` |
| `CodeReview/ReadPlacedSpec` | review lead | small | medium | `specFound`, `specNotFound`, `trackerDown` |
| `CodeReview/FindStandards` | review lead | small | medium | `standardsListed`, `noStandards` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `issuesReported`, `noIssues`, `reviewImpossible` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `issuesReported`, `noIssues`, `reviewImpossible` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1571 lines of JSON; 2 process(es), 18 leaves (7 agent), 22 states with composites;
- library: 60 generated files, 8239 lines; 28 generated paths.

## Sequence

`cli sequence processes`:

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
  CodeReview->>CodeReview_agent: Pin (ref, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, commits, diffCommand, diffStat, notice, resolvedCommit
  CodeReview->>role_user: AskFixedPoint: asks askFixedPoint
  role_user-->>CodeReview: answers askFixedPoint
  Note over CodeReview: again: AskFixedPoint —fixedPointGiven→ Pin
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindIssue (spec.md, commits, repo, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindIssue_rounds, axes, issueNotice, specSource
  CodeReview->>CodeReview_agent: FindSpecFile (spec.md, commits, repo, specPath)
  CodeReview_agent-->>CodeReview: spec.md, FindSpecFile_rounds, axes, specSearch, specSource
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: ReadPlacedSpec (spec.md, repo, specPlace, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, ReadPlacedSpec_rounds, axes, issueNotice, specSearch, specSource
  Note over CodeReview: again: FindIssue —noIssueFound→ FindSpecFile
  Note over CodeReview: again: FindIssue —trackerDown→ FindSpecFile
  Note over CodeReview: again: ReadPlacedSpec —specNotFound→ AskSpec
  Note over CodeReview: again: ReadPlacedSpec —trackerDown→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, standardsFiles, standardsSearch
  loop each item of vars.axes
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, smellBaseline, spec, reportWords)
      AxisReview->>AxisReview_agent: ReviewStandards (axis-report.md, commits, diffCommand, repo, reportWords, smellBaseline, standardsFiles)
      AxisReview_agent-->>AxisReview: axis-report.md, ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (axis-report.md, commits, diffCommand, repo, reportWords, spec)
      AxisReview_agent-->>AxisReview: axis-report.md, ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes summaries/*.md
      Note over AxisReview: again: ReviewStandards —noIssues→ Publish
      Note over AxisReview: again: ReviewStandards —failed→ EndAxisNotReviewed
      Note over AxisReview: again: ReviewSpec —issuesReported→ Publish
      Note over AxisReview: again: ReviewSpec —noIssues→ Publish
      Note over AxisReview: again: ReviewSpec —checkFailed→ EndAxisNotReviewed
      Note over AxisReview: again: ReviewSpec —failed→ EndAxisNotReviewed
    AxisReview-->>-CodeReview: axisNotReviewed | axisReviewed (ReviewAxes joins)
  end
  Shared-->>CodeReview: Aggregate reads reports/spec.md
  Shared-->>CodeReview: Aggregate reads reports/standards.md
  Shared-->>CodeReview: Aggregate reads summaries/spec.md
  Shared-->>CodeReview: Aggregate reads summaries/standards.md
  Shared-->>CodeReview: AnyReport reads reports/spec.md
  Shared-->>CodeReview: AnyReport reads reports/standards.md
  Note over CodeReview: again: TrackerGiven —trackerMissing→ FixedPoint
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: FindStandards —noStandards→ ReviewAxes
  Note over CodeReview: again: ReviewAxes —childFailed→ AnyReport
  Note over CodeReview: again: AnyReport —reportsIn→ Aggregate
```

