# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1162 lines) into 38 files (3790 lines). 9 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 12 pairs, 4 covering routes; CodeReview 27 pairs, 12 covering routes; 5 ms)
cases: ok (13 table leaves, 8490 cases, 3 from cases.json; 412 ms)
  paths-needed: 13 crossings, 6 covered, 7 no path checks; keep 2 of 10 paths: ask-spec-spec-named, real-reviewed
  NEEDED      AxisReview: var findingCount (CheckStandards, CheckSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: var worst (CheckStandards, CheckSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: file report.md (CheckStandards, CheckSpec → Publish): no path checks it where it is used
  NEEDED      CodeReview: var axes (FindSpec, AskSpec → ReviewAxes, Aggregate): no path checks it where it is used
  NEEDED      CodeReview: file spec.md (FindSpec → ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (ReviewAxes → AxisReview/Publish, AxisReview/NoteMissing): no path checks it where it is used
  NEEDED      CodeReview: parameter wordLimit of AxisReview (ReviewAxes → AxisReview/CheckStandards, AxisReview/CheckSpec): no path checks it where it is used
PASS       ask-fixed-point-fixed-point-named (reviewed)
PASS       ask-fixed-point-no-fixed-point (noFixedPoint)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-named (reviewed)
PASS       check-failed (checkFailed)
PASS       empty-diff (emptyDiff)
PASS       failed (failed)
PASS       no-fixed-point (noFixedPoint)
PASS       reviewed (reviewed)
  unproved  AxisReview: 7 of 12 pair(s) no path's trace takes, each on a covering route: CheckSpec:revise, CheckSpec:failed, CheckStandards:revise, CheckStandards:failed, NoteMissing:noReport, CheckSpec:checkFailed, CheckStandards:checkFailed
  unproved  CodeReview: 10 of 27 pair(s) no path's trace takes, each on a covering route: AskFixedPoint:reask, FindSpec:revise, FindSpec:failed, FindStandards:revise, FindStandards:failed, AskSpec:reask, ReviewAxes:axisMissing, ReviewAxes:childFailed, FindSpec:checkFailed, FindStandards:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `empty-diff` | `emptyDiff` | the shortest route to the end `emptyDiff` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-fixed-point-fixed-point-named` | `reviewed` | `AskFixedPoint` sends `fixedPointNamed` back to `Pin` once |
| `ask-spec-spec-named` | `reviewed` | `AskSpec` sends `specNamed` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `ask-fixed-point-no-fixed-point` | `noFixedPoint` | `AskFixedPoint` sends `noFixedPoint` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop, or go on without fetching issues? | go on, and tell the user in the report to run /setup-matt-pocock-skills. The text says to "tell the user" but not to stop, and the Standards axis, plus a Spec axis fed by a path or spec file, can run without a tracker. Issues cannot be fetched, so fall through to the other spec sources. | assume | CodeReview.FindSpec's brief (an empty trackerDoc skips the issue references and goes on to the other sources) and CodeReview.Aggregate (review.md tells the user to run /setup-matt-pocock-skills) |
| `specUnreadable` | When the spec the user points at cannot be read, what happens? | ask the user again. This is practice, extending "ask the user where the spec is": say that the path could not be read, and if they then say there is no spec, skip the Spec axis and report "no spec available". | fact | CodeReview.FindSpec's specNotFound → AskSpec, whose message shows searched (the location that could not be read); its noSpec answer leaves the Standards axis alone |
| `specDeclined` | When the user dismisses the question about the spec without answering, what happens? | review the Standards axis only, as if there were no spec, and note in the report that no spec was available. The text skips only the Spec axis when there is no spec ("If the spec is missing, skip the Spec sub-agent and note this in the final report"). Treating a dismissal the same way is a judgement, since the text covers only the user saying there isn't one. | assume | CodeReview.AskSpec's declined answer sends noSpec and sets axes to standards only; Aggregate writes "no spec available" |
| `axisFailed` | When one sub-agent returns no usable report, what happens? | report the other axis and say this one has no report. This is practice, not text: the axes are deliberately separate, so one failing should not discard the other. A missing report must not be presented as zero findings. | fact | AxisReview.NoteMissing (a reviewer that failed, or whose report never passed its check, is recorded as having no report); CodeReview.ReviewAxes waits for both axes, and Aggregate shows that note beside the other axis's report |

## Outside systems and their fakes

- repository: The git repository under review. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repository`.
- issue tracker: Where the issues the commits refer to live. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- Each reviewer returns its findings as a list and names its worst issue; the summary line is composed from them.: The totals and the worst issue per axis then come from the axis's own reviewer, and nothing ranks across axes. (source: "total findings per axis, and the worst issue _within each axis_ (if any)")
- Uncommitted changes are not reviewed.: The diff command the source fixes compares commits up to HEAD. (source: "`git diff <fixed-point>...HEAD`")

## Out of scope

- The section Why two axes: It explains the separation; the model keeps it by never merging the reports. (source: "Reporting them separately stops one axis from masking the other")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | coordinator | small | low | `pinned`, `noFixedPoint`, `emptyDiff` |
| `CodeReview/FindSpec` | coordinator | small | low | `specFound`, `specNotFound` |
| `CodeReview/FindStandards` | coordinator | small | low | `standardsListed` |
| `AxisReview/CheckStandards` | standards reviewer | normal | medium | `standardsChecked` |
| `AxisReview/CheckSpec` | spec reviewer | normal | medium | `specChecked` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1162 lines of JSON; 2 process(es), 13 leaves (5 agent), 15 states with composites;
- library: 38 generated files, 3790 lines; 9 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor Person
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>CodeReview_agent: Pin (base, diffCommand)
  CodeReview_agent-->>CodeReview: Pin_rounds, commits, fixedCommit, problem
  CodeReview->>Person: AskFixedPoint: asks askFixedPoint
  Person-->>CodeReview: answers askFixedPoint
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, specLocation)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, axes, searched, specSource
  CodeReview->>CodeReview_agent: FindStandards
  CodeReview_agent-->>CodeReview: FindStandards_rounds, conventionalFiles, standardsFiles
  CodeReview->>Person: AskSpec: asks askSpec
  Person-->>CodeReview: answers askSpec
  loop each item of vars.axes.filter(a, a != "spec" || files["spec.md"] != "")
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repository, diffCommand, commits, standardsFiles, spec, wordLimit)
      AxisReview->>AxisReview_agent: CheckSpec (report.md)
      AxisReview_agent-->>AxisReview: report.md, CheckSpec_rounds, findingCount, specFindings, worst
      AxisReview->>AxisReview_agent: CheckStandards (report.md)
      AxisReview_agent-->>AxisReview: report.md, CheckStandards_rounds, findingCount, standardsFindings, worst
      AxisReview->>Shared: Publish writes results/*.md
      AxisReview->>Shared: Publish writes results/*-summary.md
      AxisReview->>Shared: NoteMissing writes results/*.md
      AxisReview->>Shared: NoteMissing writes results/*-summary.md
      Note over AxisReview: again: CheckSpec —failed→ NoteMissing
      Note over AxisReview: again: CheckStandards —standardsChecked→ Publish
      Note over AxisReview: again: CheckStandards —checkFailed→ NoteMissing
      Note over AxisReview: again: CheckStandards —failed→ NoteMissing
    AxisReview-->>-CodeReview: reported | noReport (ReviewAxes joins)
  end
  Shared-->>CodeReview: Aggregate reads results/spec-summary.md
  Shared-->>CodeReview: Aggregate reads results/spec.md
  Shared-->>CodeReview: Aggregate reads results/standards-summary.md
  Shared-->>CodeReview: Aggregate reads results/standards.md
  Note over CodeReview: again: AskFixedPoint —fixedPointNamed→ Pin
  Note over CodeReview: again: AskSpec —specNamed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
  Note over CodeReview: again: ReviewAxes —axisMissing→ Aggregate
```

