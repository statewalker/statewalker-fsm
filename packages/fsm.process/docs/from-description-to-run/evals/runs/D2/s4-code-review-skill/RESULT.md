# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1232 lines) into 43 files (4666 lines). 15 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 12 pairs, 4 covering routes; CodeReview 30 pairs, 12 covering routes; 6 ms)
cases: ok (14 table leaves, 8211 cases, 9 from cases.json; 429 ms)
  paths-needed: 13 crossings, 8 covered, 5 no path checks; keep 2 of 16 paths: ask-spec-spec-located, real-reported
  NEEDED      AxisReview: var total (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: var worstIssue (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: file report.md (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (Review → AxisReview/PickAxis, AxisReview/Publish, AxisReview/PublishFailure): no path checks it where it is used
  NEEDED      CodeReview: parameter spec of AxisReview (Review → AxisReview/ReviewSpec): no path checks it where it is used
PASS       ask-fixed-point-point-named (reported)
PASS       ask-spec-no-spec (reported)
PASS       ask-spec-spec-located (reported)
PASS       axis-review-reviewed (reported)
PASS       check-failed (checkFailed)
PASS       diff-empty (diffEmpty)
PASS       failed (failed)
PASS       find-spec-revised (reported)
PASS       find-standards-nothing-documented (reported)
PASS       find-standards-revised (reported)
PASS       fixed-point-unresolved (fixedPointUnresolved)
PASS       pin-diff-fixed-point-unresolved (fixedPointUnresolved)
PASS       pin-diff-revised (reported)
PASS       reported (reported)
PASS       tracker-missing (trackerMissing)
  unproved  AxisReview: 7 of 12 pair(s) no path's trace takes, each on a covering route: ReviewSpec:revise, ReviewSpec:failed, ReviewStandards:revise, ReviewStandards:failed, PublishFailure:unreviewed, ReviewSpec:checkFailed, ReviewStandards:checkFailed
  unproved  CodeReview: 8 of 30 pair(s) no path's trace takes, each on a covering route: AskFixedPoint:reask, FindSpec:failed, FindStandards:failed, AskSpec:reask, Review:axisUnreviewed, Review:childFailed, FindSpec:checkFailed, FindStandards:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reported` | `reported` | the shortest route to the end `reported` |
| `tracker-missing` | `trackerMissing` | the shortest route to the end `trackerMissing` |
| `fixed-point-unresolved` | `fixedPointUnresolved` | the shortest route to the end `fixedPointUnresolved` |
| `diff-empty` | `diffEmpty` | the shortest route to the end `diffEmpty` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-spec-spec-located` | `reported` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reported` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `pin-diff-revised` | `reported` | `PinDiff`'s check sends a malformed answer back once |
| `find-spec-revised` | `reported` | `FindSpec`'s check sends a malformed answer back once |
| `find-standards-revised` | `reported` | `FindStandards`'s check sends a malformed answer back once |
| `ask-fixed-point-point-named` | `reported` | `AskFixedPoint` sends `pointNamed` |
| `pin-diff-fixed-point-unresolved` | `fixedPointUnresolved` | `PinDiff` sends `fixedPointUnresolved` |
| `find-standards-nothing-documented` | `reported` | `FindStandards` sends `nothingDocumented` |
| `axis-review-reviewed` | `reported` | in each AxisReview, `PickAxis` sends `standardsAxis`, on the route of `reported` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop after telling the user to run /setup-matt-pocock-skills, or go on without the tracker? | Stop there; the user runs the setup and starts again. The text treats the tracker as something that should already be in place ("The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`") but does not say outright to stop. I would accept stopping, because the first spec source is fetched "via the workflow in the tracker doc", and going on without it could review against the wrong spec or miss it. | assume | CodeReview/CheckTracker: trackerMissing sets notice and ends the run (the default) |
| `reviewerFails` | When one of the two sub-agents fails to return a usable report, does the review fail, or go out with the other axis alone? | The report goes out with the other axis and says which one failed. The text does not cover a failure, but the two axes are deliberately independent and a skipped Spec axis is already handled this way ("skip the Spec sub-agent and note this in the final report"), so a usable review on one axis is worth delivering as long as the failed axis is clearly marked as not reviewed, never as having no findings. | assume | AxisReview/PublishFailure and its end unreviewed; CodeReview/Review sends axisUnreviewed to Aggregate, which marks the failed axis not reviewed |

## Outside systems and their fakes

- repository: The git repository under review, reached with git. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- issue tracker: The tracker holding the originating issue, reached as the tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- A user who declines to name a fixed point ends the run as fixedPointUnresolved: The review cannot start without a fixed point that resolves. (source: "If they didn't specify one, ask for it.")
- A user who declines to say where the spec is counts as having none: The Standards review can still run, and the report says no spec was available. (source: "If they say there isn't one")
- When the place the user gives holds no spec, the user is asked again: The user can still say there is none. (source: "ask the user where the spec is")
- When both sub-agents fail, review.md still goes out with both axes marked not reviewed: The owner's answer covers one failure; marking each failed axis says the same for two. (source: "aggregate the reports they return")

## Out of scope

- The section Why two axes: It explains the separation the two reviews and the unmerged report already keep. (source: "A change can pass one axis and fail the other")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/PinDiff` | review lead | small | low | `pinned`, `fixedPointUnresolved`, `diffEmpty` |
| `CodeReview/FindSpec` | review lead | normal | medium | `specFound`, `specNotFound` |
| `CodeReview/FindStandards` | review lead | small | low | `standardsListed`, `nothingDocumented` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `standardsReviewed` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `specReviewed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1232 lines of JSON; 2 process(es), 14 leaves (5 agent), 16 states with composites;
- library: 43 generated files, 4666 lines; 15 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  actor Person
  participant CodeReview_agent as CodeReview agent
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>Person: AskFixedPoint: asks askFixedPoint
  Person-->>CodeReview: answers askFixedPoint
  CodeReview->>CodeReview_agent: PinDiff (pinnedPoint)
  CodeReview_agent-->>CodeReview: PinDiff_rounds, commits, diffCommand, notice, resolvedCommit
  CodeReview->>CodeReview_agent: FindSpec (commits, specPlace)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, axes, specSearched, specText
  CodeReview->>CodeReview_agent: FindStandards
  CodeReview_agent-->>CodeReview: FindStandards_rounds, foundFiles, namedDocs, standardsFiles
  CodeReview->>Person: AskSpec: asks askSpec
  Person-->>CodeReview: answers askSpec
  loop each item of vars.axes
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, spec)
      AxisReview->>AxisReview_agent: ReviewSpec (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, findings, total, worst, worstIssue
      AxisReview->>AxisReview_agent: ReviewStandards (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, findings, total, worst, worstIssue
      AxisReview->>Shared: Publish writes reviews/*.md
      AxisReview->>Shared: Publish writes reviews/*-summary.md
      AxisReview->>Shared: PublishFailure writes reviews/*.md
      AxisReview->>Shared: PublishFailure writes reviews/*-summary.md
      Note over AxisReview: again: ReviewSpec —failed→ PublishFailure
      Note over AxisReview: again: ReviewStandards —standardsReviewed→ Publish
      Note over AxisReview: again: ReviewStandards —checkFailed→ PublishFailure
      Note over AxisReview: again: ReviewStandards —failed→ PublishFailure
    AxisReview-->>-CodeReview: reviewed | unreviewed (Review joins)
  end
  Shared-->>CodeReview: Aggregate reads reviews/spec-summary.md
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/standards-summary.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Note over CodeReview: again: AskFixedPoint —pointNamed→ PinDiff
  Note over CodeReview: again: FindStandards —nothingDocumented→ Review
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
  Note over CodeReview: again: Review —axisUnreviewed→ Aggregate
```

