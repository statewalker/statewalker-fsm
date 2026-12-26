# RESULT

Verified: 2 process(es) compiled by the D compiler from `model.json` (1079 lines) into 43 files (4541 lines). 14 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 11 pairs, 6 covering routes; CodeReview 27 pairs, 12 covering routes; 5 ms)
cases: ok (12 table leaves, 7417 cases, 13 from cases.json; 350 ms)
  paths-needed: 14 crossings, 10 covered, 4 no path checks; keep 2 of 16 paths: ask-spec-spec-located, real-reviewed
  NEEDED      AxisReview: var findings (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: var worst (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: file report.md (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (ReviewAxes → AxisReview/PickAxis, AxisReview/Publish): no path checks it where it is used
PASS       ask-fixed-point-fixed-point-named (reviewed)
PASS       ask-fixed-point-no-fixed-point (noFixedPoint)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-located (reviewed)
PASS       axis-review-reported (reviewed)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       find-spec-revised (reviewed)
PASS       find-standards-revised (reviewed)
PASS       no-fixed-point (noFixedPoint)
PASS       nothing-to-review (nothingToReview)
PASS       pin-diff-revised (reviewed)
PASS       review-axes-child-failed (childFailed)
PASS       reviewed (reviewed)
  unproved  AxisReview: 5 of 11 pair(s) no path's trace takes, each on a covering route: ReviewStandards:revise, ReviewSpec:revise, ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 7 of 27 pair(s) no path's trace takes, each on a covering route: AskFixedPoint:reask, FindSpec:failed, FindStandards:failed, AskSpec:reask, ReviewAxes:axisMissing, FindSpec:checkFailed, FindStandards:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/AskFixedPoint: fixedPointRefused → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/PinDiff: unresolved → the end noFixedPoint: sent as noFixedPoint
EVENT   CodeReview/PinDiff: emptyDiff → the end nothingToReview: sent as nothingToReview
EVENT   CodeReview/Aggregate: reviewWritten → the end reviewed: sent as reviewed
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `nothing-to-review` | `nothingToReview` | the shortest route to the end `nothingToReview` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-fixed-point-fixed-point-named` | `reviewed` | `AskFixedPoint` sends `fixedPointNamed` back to `PinDiff` once |
| `ask-spec-spec-located` | `reviewed` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `pin-diff-revised` | `reviewed` | `PinDiff`'s check sends a malformed answer back once |
| `find-spec-revised` | `reviewed` | `FindSpec`'s check sends a malformed answer back once |
| `find-standards-revised` | `reviewed` | `FindStandards`'s check sends a malformed answer back once |
| `ask-fixed-point-no-fixed-point` | `noFixedPoint` | `AskFixedPoint` sends `noFixedPoint` |
| `review-axes-axis-missing` | `reviewed` | `ReviewAxes` sends `axisMissing` (speculative) |
| `review-axes-child-failed` | `childFailed` | `ReviewAxes` sends `childFailed` (speculative) |
| `axis-review-reported` | `reviewed` | in each AxisReview, `PickAxis` sends `specAxis`, on the route of `reviewed` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
review-axes-axis-missing: FAIL       review-axes-axis-missing (route ReviewAxes:axisMissing: not found after FindStandards)
```

Notes:
- review-axes-axis-missing: AxisReview's agents play their default rows

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `badFixedPoint` | When the fixed point does not resolve or the diff is empty, does the review stop, or is the user asked for another fixed point? | Stop and say why. The text says: "A bad ref or empty diff should fail here, not inside two parallel sub-agents." No sub-agents are started. The user can run the review again with another fixed point. Asking for one is prescribed only when none was specified ("If they didn't specify one, ask for it"). | fact | CodeReview/PinDiff: unresolved ends noFixedPoint, emptyDiff ends nothingToReview, with failure saying why |
| `missingTracker` | When no issue tracker was provided, does the review stop until the user has run /setup-matt-pocock-skills, or go on with the other places a spec can be? | Go on with the other places, and still tell the user to run `/setup-matt-pocock-skills`, noting that issue references could not be fetched. The text requires telling the user but does not say to stop. The tracker serves only the first spec source, and the purpose (a two-axis review) is still met through a passed path, a spec file or asking the user, with the Standards axis not needing the tracker at all. | assume | CodeReview/FindSpec goes on without trackerDoc and returns trackerFound; AskSpec's message and review.md tell the user to run the setup |

## Outside systems and their fakes

- repository: The git repository under review. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- tracker: The issue tracker holding the originating issues. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- An axis whose report keeps failing its check is noted as having no report, and the other axis is still reported: The source does not say what happens then; the two axes are separate. (source: "aggregate the reports they return")
- A user who declines to say where the spec is is taken as having none: the review goes on with Standards alone: The source skips the Spec axis without a spec; the Standards axis does not need one. (source: "If they say there isn't one")
- A place the user names that gives no spec is asked about again: It is again the case where nothing is found. (source: "If nothing is found, ask the user where the spec is")
- The Spec reviewer is not started without a spec; the review says `no spec available` in its place: The source says both that the sub-agent reports it and that it is skipped; step 4 skips it. (source: "If the spec is missing, skip the Spec sub-agent and note this in the final report")

## Out of scope

- The setup of the issue tracker (/setup-matt-pocock-skills): It prepares the skill's own runtime, before a review; the review only tells the user to run it when the tracker doc is absent. (source: "tell the user to run `/setup-matt-pocock-skills`")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/PinDiff` | review lead | small | medium | `pinned`, `unresolved`, `emptyDiff` |
| `CodeReview/FindSpec` | review lead | small | medium | `specFound`, `specNotFound` |
| `CodeReview/FindStandards` | review lead | small | medium | `standardsListed` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `axisReported` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `axisReported` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1079 lines of JSON; 2 process(es), 12 leaves (5 agent), 14 states with composites;
- library: 43 generated files, 4541 lines; 15 generated paths.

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
  CodeReview->>CodeReview_agent: PinDiff (diffCommand, fixedPoint)
  CodeReview_agent-->>CodeReview: PinDiff_rounds, commits, diffStat, failure, resolvedCommit
  CodeReview->>Person: AskFixedPoint: asks askFixedPoint
  Person-->>CodeReview: answers askFixedPoint
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, fixedPoint, specLocation)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, axes, specSearch, specSource, specText, trackerFound
  CodeReview->>CodeReview_agent: FindStandards
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, standardsFiles
  CodeReview->>Person: AskSpec: asks askSpec
  Person-->>CodeReview: answers askSpec
  loop each item of vars.axes
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, smellBaseline, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes *.md
      AxisReview->>Shared: Publish writes *-summary.txt
      Note over AxisReview: again: ReviewSpec —axisReported→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | reported (ReviewAxes joins)
  end
  Shared-->>CodeReview: Aggregate reads spec-summary.txt
  Shared-->>CodeReview: Aggregate reads spec.md
  Shared-->>CodeReview: Aggregate reads standards-summary.txt
  Shared-->>CodeReview: Aggregate reads standards.md
  Note over CodeReview: again: AskFixedPoint —fixedPointNamed→ PinDiff
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
  Note over CodeReview: again: ReviewAxes —axisMissing→ Aggregate
```

