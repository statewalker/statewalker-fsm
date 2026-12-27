# RESULT

Verified: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1593 lines) into 60 files (7449 lines). 28 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 14 pairs, 6 covering routes; CodeReview 43 pairs, 17 covering routes; 8 ms)
cases: ok (18 table leaves, 5591 cases, 24 from cases.json; 629 ms)
  paths-needed: 16 crossings, 15 covered, 1 no path checks; keep 3 of 29 paths: ask-fixed-point-bad-ref, ask-spec-spec-located, real-reviewed
  NEEDED      CodeReview: parameter wordLimit of AxisReview (ReviewAxes → AxisReview/ReviewStandards, AxisReview/ReviewSpec): no path checks it where it is used
  branches: 8 decision branches, 8 taken by a path
PASS       ask-fixed-point-bad-ref (badRef)
PASS       ask-fixed-point-fixed-point-named (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-located (reviewed)
PASS       axis-review-end-unreported-unreported-elsewhere (reviewed)
PASS       axis-review-review-spec-unreported-elsewhere (reviewed)
PASS       bad-ref (badRef)
PASS       empty-diff (emptyDiff)
PASS       find-spec-check-failed (reviewFailed)
PASS       find-spec-failed (reviewFailed)
PASS       find-spec-locally-check-failed (reviewFailed)
PASS       find-spec-locally-failed (reviewFailed)
PASS       find-spec-locally-review-failed (reviewFailed)
PASS       find-spec-locally-revised (reviewed)
PASS       find-spec-locally-spec-found (reviewed)
PASS       find-spec-locally-spec-not-found (reviewed)
PASS       find-spec-review-failed (reviewFailed)
PASS       find-standards-check-failed (reviewFailed)
PASS       find-standards-failed (reviewFailed)
PASS       find-standards-review-failed (reviewFailed)
PASS       pin-check-failed (reviewFailed)
PASS       pin-failed (reviewFailed)
PASS       pin-revised (reviewed)
PASS       review-axes-axis-missing-none-review-failed (reviewFailed)
PASS       review-axes-axis-missing (reviewed)
PASS       review-failed (reviewFailed)
PASS       reviewed (reviewed)
PASS       tracker-missing (trackerMissing)
  unproved  AxisReview: 5 of 14 pair(s) no path's trace takes, each on a covering route: ReviewStandards:revise, ReviewSpec:revise, ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 3 of 43 pair(s) no path's trace takes, each on a covering route: AskFixedPoint:reask, SpecSource/AskSpec:reask, ReviewAxes:childFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/AskFixedPoint: noFixedPoint → the end badRef: sent as badRef
EVENT   CodeReview/Pin: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindSpec: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindSpecLocally: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/FindStandards: repositoryDown → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/AnyReport: noneReported → the end reviewFailed: sent as reviewFailed
EVENT   CodeReview/Aggregate: aggregated → the end reviewed: sent as reviewed
EVENT   CodeReview/TellFailure: told → the end reviewFailed: sent as reviewFailed
EVENT   AxisReview/ReviewStandards: repositoryDown → the end unreported: sent as unreported
EVENT   AxisReview/ReviewSpec: repositoryDown → the end unreported: sent as unreported
EVENT   AxisReview/HandBack: handedBack → the end reported: sent as reported
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `bad-ref` | `badRef` | the shortest route to the end `badRef` |
| `empty-diff` | `emptyDiff` | the shortest route to the end `emptyDiff` |
| `tracker-missing` | `trackerMissing` | the shortest route to the end `trackerMissing` |
| `review-failed` | `reviewFailed` | the shortest route to the end `reviewFailed` |
| `ask-fixed-point-fixed-point-named` | `reviewed` | `AskFixedPoint` sends `fixedPointNamed` back to `Pin` once |
| `find-spec-locally-spec-found` | `reviewed` | `FindSpecLocally` sends `specFound` back to `FindStandards` once |
| `find-spec-locally-spec-not-found` | `reviewed` | `FindSpecLocally` sends `specNotFound` back to `AskSpec` once |
| `find-spec-locally-check-failed` | `reviewFailed` | `FindSpecLocally` sends `checkFailed` back to `TellFailure` once |
| `find-spec-locally-failed` | `reviewFailed` | `FindSpecLocally` sends `failed` back to `TellFailure` once |
| `ask-spec-spec-located` | `reviewed` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers |
| `find-standards-check-failed` | `reviewFailed` | `FindStandards` sends `checkFailed` back to `TellFailure` once |
| `find-standards-failed` | `reviewFailed` | `FindStandards` sends `failed` back to `TellFailure` once |
| `pin-revised` | `reviewed` | the check sends a malformed answer back once: `Pin`, `FindSpec`, `FindStandards` |
| `find-spec-locally-revised` | `reviewed` | the check sends a malformed answer back once: `FindSpecLocally` |
| `ask-fixed-point-bad-ref` | `badRef` | `AskFixedPoint` sends `badRef`, declined |
| `pin-check-failed` | `reviewFailed` | `Pin` sends `checkFailed` |
| `pin-failed` | `reviewFailed` | `Pin` sends `failed` |
| `find-spec-review-failed` | `reviewFailed` | `FindSpec` sends `reviewFailed` |
| `find-spec-check-failed` | `reviewFailed` | `FindSpec` sends `checkFailed` |
| `find-spec-failed` | `reviewFailed` | `FindSpec` sends `failed` |
| `find-spec-locally-review-failed` | `reviewFailed` | `FindSpecLocally` sends `reviewFailed` |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec`, declined |
| `find-standards-review-failed` | `reviewFailed` | `FindStandards` sends `reviewFailed` |
| `review-axes-axis-missing` | `reviewed` | `ReviewAxes` sends `axisMissing` |
| `axis-review-review-spec-unreported-elsewhere` | `reviewed` | one AxisReview: `ReviewSpec` sends `unreported`, on the route of `review-axes-axis-missing` |
| `axis-review-end-unreported-unreported-elsewhere` | `reviewed` | one AxisReview: `EndUnreported` sends `unreported`, on the route of `review-axes-axis-missing` |
| `review-axes-axis-missing-none-review-failed` | `reviewFailed` | `ReviewAxes` sends `axisMissing`, with no child reaching the join; there `AnyReport` sends `reviewFailed` |

Notes:
- no writer of reported.md before it is read
- path review-axes-child-failed dropped: not realizable by the generated data (ReviewAxes: AxisReview has no agent on its way to fail)
- path any-report-review-failed dropped: not realizable by the generated data (AnyReport sends someReported, not reviewFailed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop once the user is told to run /setup-matt-pocock-skills, or go on without the tracker? | Stop: the user runs the setup, then asks again. The text makes the tracker something the review expects to have, and its only instruction when it is missing is to send the user to set it up. | assume | CodeReview.TrackerProvided: trackerMissing goes to the end trackerMissing, with notice |
| `agent-failure:CodeReview.steps[Pin,FindSpec,FindStandards].next.failed` | when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Pin (after acting on repository); FindSpec (after acting on repository, issue tracker); FindStandards (after acting on repository) | Yes, for each of Pin, FindSpec and FindStandards the run ends failed, telling the user which step failed and why. No review has been produced yet, so there is nothing to keep. For Pin the text says a bad ref or empty diff "should fail here"; for the other two this is practice. | fact | failed and checkFailed of Pin, FindSpec, FindSpecLocally and FindStandards go to TellFailure, then the end reviewFailed |
| `trackerDown` | When the commits refer to an issue the tracker does not give (it refuses, or is down), what happens? | Go on to the passed path and the repository's files, and ask the user only if those give nothing. The text says to look "in this order" and "If nothing is found, ask the user where the spec is". As practice, the report should also say that the referenced issue could not be fetched. | fact | CodeReview.FindSpec: trackerDown goes to FindSpecLocally, which goes to AskSpec only when it finds nothing; Aggregate puts trackerNote under ## Spec |
| `system-failure:roles.repository` | what does the process do when repository refuses or is down? 3 steps reach it with one outcome and no failure route: CodeReview/FindStandards, AxisReview/ReviewStandards, AxisReview/ReviewSpec | If the repository cannot be read for FindStandards, the run ends failed and says why. If it fails for one of the reviewers, that axis has no report: the other axis is still reported, and the run fails only if neither axis produces one. No special retry or recovery is needed. This is practice, not text. | fact | roles.repository.failure: repositoryDown goes to the end reviewFailed in CodeReview, to the end unreported in AxisReview; AnyReport fails the run when no axis reported |
| `specNotThere` | When the spec is not where the user said it is, what happens? | Ask the user again, saying what was found there. They can give another location or say there is no spec, in which case only Standards is reviewed. This is practice: a wrong path is usually a slip the user can correct. | fact | CodeReview.FindSpec: specNotFound goes to AskSpec, which shows searchNotes and offers another location or no spec |
| `agent-failure:AxisReview.steps[ReviewStandards,ReviewSpec].next.failed` | when an agent step of AxisReview fails or cannot give a valid answer, the whole run ends failed, and the parent's spawn fails with it: is that right for each, or does one keep what was done (a report, a hand-off)? ReviewStandards (after acting on repository); ReviewSpec (after acting on repository) | A failed reviewer may end its own AxisReview as failed, for both ReviewStandards and ReviewSpec, but this must not discard the other axis. The parent reports the axis that finished and states that the failed one has no report. The two axes are deliberately separate, so one should not hide the other. | assume | failed and checkFailed of both reviewers go to AxisReview's end unreported; ReviewAxes.axisMissing goes on to the report |
| `specUnanswered` | When the user dismisses the question about the spec without an answer, what happens? | Treat it as no spec: review the Standards axis only, and note in the report that no spec was available. The Standards review is still useful and does not depend on the answer. | assume | CodeReview.AskSpec: the declined answer sends noSpec; Aggregate writes "no spec available" |
| `child-failure:CodeReview/ReviewAxes.next.childFailed` | when one AxisReview child fails, what happens to the others and to CodeReview? Today the whole run fails | The other AxisReview runs to completion and CodeReview aggregates what it returns, stating under the failed axis that it has no report. CodeReview ends failed only if no axis that was started returns a report. The purpose is to stop one axis from masking the other. | assume | ReviewAxes: axisMissing and childFailed go to Collect; AnyReport goes to Aggregate, or to the end reviewFailed when no axis reported |
| `reviewerFails` | When one of the two sub-agents gives no usable report, what happens? | Report the other axis, saying under the missing one that it has no report. The axes are independent, and a missing report must not read as a pass. | assume | CodeReview.Aggregate writes "no report" under the axis whose review failed |

## Outside systems and their fakes

- repository: The git repository under review, checked out at the HEAD to review. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repository`.
- issue tracker: The issue tracker holding the originating issues, reached as its tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- When an agent step breaks down, notice names the step and that its agent could not work or gave no valid answer, not the engine's own error text: The model's expressions cannot read the engine's error; it stays in the run's record. When the repository cannot be read, the agent itself says why in notice. (source: "A bad ref or empty diff should fail here")

## Assumptions and ambiguities

- Without a spec, the Spec sub-agent is not started, and the report itself says "no spec available" under ## Spec: Step 2 says the sub-agent skips and reports it, step 4 says to skip the sub-agent and note it in the final report: both give the same report. (source: "If the spec is missing, skip the Spec sub-agent and note this in the final report")
- The reports go into report.md verbatim, composed by code: The source allows verbatim or lightly cleaned; verbatim keeps the axes unmerged and unranked by construction. (source: "verbatim or lightly cleaned")
- Each reviewer marks its findings with their kind and returns their total and its worst issue: The summary needs both, and only the axis's own reviewer ranks within its axis; no step compares the axes. (source: "Don't pick a single winner across axes")
- A user who names no fixed point when asked ends the run at badRef: Without a fixed point there is no ref to resolve; the source has the review fail there. (source: "A bad ref or empty diff should fail here")

## Out of scope

- Starting every sub-agent with a fresh context window, and in the foreground: The engine does both: each agent step runs in a session of its own, and the spawn waits for every child before the report is put together. (source: "Start every sub-agent with a fresh context window")
- The section on why there are two axes: It explains the design and asks for no work: the separate children and the two headings carry it. (source: "Reporting them separately stops one axis from masking the other")
- When the skill is to be used: It tells the source's own runtime when to start the skill; here the user starts the run. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to "review since X"")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | review lead | small | low | `pinned`, `badRef`, `emptyDiff`, `repositoryDown` |
| `CodeReview/FindSpec` | review lead | small | low | `specFound`, `specNotFound`, `trackerDown`, `repositoryDown` |
| `CodeReview/FindSpecLocally` | review lead | small | low | `specFound`, `specNotFound`, `repositoryDown` |
| `CodeReview/FindStandards` | review lead | small | low | `standardsListed`, `repositoryDown` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | high | `standardsReviewed`, `repositoryDown` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | high | `specReviewed`, `repositoryDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1593 lines of JSON; 2 process(es), 18 leaves (6 agent), 21 states with composites;
- library: 60 generated files, 7449 lines; 28 generated paths.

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
  CodeReview->>CodeReview_agent: Pin (pinnedPoint, repository)
  CodeReview_agent-->>CodeReview: Pin_rounds, commits, diffCommand, notice, stage
  CodeReview->>role_user: AskFixedPoint: asks askFixedPoint
  role_user-->>CodeReview: answers askFixedPoint
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, pinnedPoint, repository, specLocation, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, axes, notice, searchNotes, stage, trackerNote
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: FindSpecLocally (spec.md, commits, pinnedPoint, repository, specPath, trackerNote)
  CodeReview_agent-->>CodeReview: spec.md, FindSpecLocally_rounds, axes, notice, searchNotes, stage
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  Note over CodeReview: again: FindSpecLocally —specNotFound→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repository)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, notice, standardsFiles
  loop each item of vars.axes
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repository, diffCommand, commits, standardsFiles, spec, wordLimit)
      AxisReview->>AxisReview_agent: ReviewStandards (findings.md, commits, diffCommand, repository, standardsFiles, wordLimit)
      AxisReview_agent-->>AxisReview: findings.md, ReviewStandards_rounds, total, worst
      AxisReview->>AxisReview_agent: ReviewSpec (findings.md, commits, diffCommand, repository, spec, wordLimit)
      AxisReview_agent-->>AxisReview: findings.md, ReviewSpec_rounds, total, worst
      AxisReview->>Shared: HandBack writes reviews/*.md
      AxisReview->>Shared: HandBack writes reviews/*-summary.md
      Note over AxisReview: again: ReviewStandards —failed→ EndUnreported
      Note over AxisReview: again: ReviewSpec —specReviewed→ HandBack
      Note over AxisReview: again: ReviewSpec —checkFailed→ EndUnreported
      Note over AxisReview: again: ReviewSpec —failed→ EndUnreported
    AxisReview-->>-CodeReview: unreported | reported (ReviewAxes joins)
  end
  Shared-->>CodeReview: Collect reads reviews/*.md
  Shared-->>CodeReview: Aggregate reads reviews/spec-summary.md
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/standards-summary.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Note over CodeReview: again: Pin —failed→ TellFailure
  Note over CodeReview: again: AskFixedPoint —fixedPointNamed→ Pin
  Note over CodeReview: again: SpecSource —checkFailed→ TellFailure
  Note over CodeReview: again: SpecSource —failed→ TellFailure
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: FindStandards —checkFailed→ TellFailure
  Note over CodeReview: again: FindStandards —failed→ TellFailure
  Note over CodeReview: again: ReviewAxes —axisMissing→ Collect
  Note over CodeReview: again: ReviewAxes —childFailed→ Collect
```

