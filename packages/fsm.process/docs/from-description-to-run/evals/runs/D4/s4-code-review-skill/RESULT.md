# RESULT

**Unverified**: 2 process(es) compiled by the D compiler from `model.json` (1123 lines) into 46 files (4950 lines). 17 generated path(s) pass; 2 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 13 pairs, 8 covering routes; CodeReview 29 pairs, 11 covering routes; 6 ms)
cases: ok (13 table leaves, 6267 cases, 15 from cases.json; 306 ms)
  paths-needed: 14 crossings, 10 covered, 4 no path checks; keep 2 of 19 paths: ask-spec-spec-pointed, real-reviewed
  NEEDED      AxisReview: var findingCount (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: var worstFinding (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      AxisReview: file findings.md (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (Reviews → AxisReview/Axis, AxisReview/Publish): no path checks it where it is used
PASS       ask-fixed-point-no-diff (noDiff)
PASS       ask-fixed-point-point-given (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-pointed (reviewed)
PASS       axis-review-published-2 (reviewed)
PASS       axis-review-published-3 (reviewed)
PASS       axis-review-published (reviewed)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       find-spec-revised (reviewed)
PASS       find-standards-no-standards (reviewed)
PASS       find-standards-revised (reviewed)
PASS       no-diff (noDiff)
PASS       pin-diff-revised (reviewed)
PASS       reviewed (reviewed)
PASS       reviews-child-failed (childFailed)
PASS       tracker-missing (trackerMissing)
AMBIGUOUS  axis-review-published: its checks also pass on axis-review-published-2 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  reviewed: its checks also pass on axis-review-published-2, axis-review-published-3 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  AxisReview: 5 of 13 pair(s) no path's trace takes, each on a covering route: ReviewStandards:revise, ReviewSpec:revise, ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 7 of 29 pair(s) no path's trace takes, each on a covering route: AskFixedPoint:reask, FindSpec:failed, FindStandards:failed, AskSpec:reask, Reviews:axisUnreported, FindSpec:checkFailed, FindStandards:checkFailed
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
| `no-diff` | `noDiff` | the shortest route to the end `noDiff` |
| `tracker-missing` | `trackerMissing` | the shortest route to the end `trackerMissing` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `ask-fixed-point-point-given` | `reviewed` | `AskFixedPoint` sends `pointGiven` back to `PinDiff` once |
| `ask-spec-spec-pointed` | `reviewed` | `AskSpec` sends `specPointed` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `pin-diff-revised` | `reviewed` | `PinDiff`'s check sends a malformed answer back once |
| `find-spec-revised` | `reviewed` | `FindSpec`'s check sends a malformed answer back once |
| `find-standards-revised` | `reviewed` | `FindStandards`'s check sends a malformed answer back once |
| `ask-fixed-point-no-diff` | `noDiff` | `AskFixedPoint` sends `noDiff` |
| `find-standards-no-standards` | `reviewed` | `FindStandards` sends `noStandards` |
| `reviews-axis-unreported` | `reviewed` | `Reviews` sends `axisUnreported` (speculative) |
| `reviews-child-failed` | `childFailed` | `Reviews` sends `childFailed` (speculative) |
| `axis-review-published` | `reviewed` | in each AxisReview, `Axis` sends `specAxis`, on the route of `reviewed` (speculative) |
| `axis-review-published-2` | `reviewed` | in each AxisReview, `ReviewStandards` sends `cleanReported`, on the route of `reviewed` (speculative) |
| `axis-review-published-3` | `reviewed` | in each AxisReview, `ReviewSpec` sends `cleanReported`, on the route of `reviewed` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
reviews-axis-unreported: FAIL       reviews-axis-unreported (route Reviews:axisUnreported: not found after FindStandards)
```

Notes:
- reviews-axis-unreported: AxisReview's agents play their default rows

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop once the user is told to run /setup-matt-pocock-skills, or go on without looking up issue references? | Stop: the user sets the tracker up and starts again. The text says "The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`", which treats the tracker as a prerequisite, though it does not say "stop" in words. Stopping is preferred because going on could silently miss the originating issue and weaken the Spec axis. | assume | CodeReview/Tracker: trackerMissing ends the run at trackerMissing, with notice naming the setup command |
| `specUnanswered` | When the user dismisses the question of where the spec is without answering, does the review go on without a spec, or stop? | Go on: review Standards only and report "no spec available". The text says "If the spec is missing, skip the Spec sub-agent and note this in the final report", and a dismissed question leaves the spec missing. Treating a dismissal like "there isn't one" is practitioner reading; the report should make clear that the Spec axis was not reviewed. | fact | CodeReview/AskSpec: a dismissal sends noSpec, axes holds standards alone; Aggregate writes "no spec available, the Spec axis was not reviewed" |

## Outside systems and their fakes

- repository: The git repository under review, reached with git. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- tracker: The issue tracker holding the originating issues. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- The two sub-agents are one child process, routed by its axis to its own reviewer: A spawn starts one process per item; each axis still runs at the same time in a fresh context, given only its own inputs. (source: "Issue both sub-agent calls together, in the foreground")

## Assumptions and ambiguities

- An axis whose sub-agent gives no valid report is noted as such in the report, beside the other axis: The source does not say what happens then; the other axis stands on its own. (source: "aggregate the reports they return")
- A user who names no fixed point when asked ends the review at noDiff: The source stops the review when there is no diff to pin, and names no other end. (source: "If they didn't specify one, ask for it")
- When the spec the user points to cannot be fetched, the user is asked again: Nothing was found, which is when the source asks the user. (source: "If nothing is found, ask the user where the spec is")

## Out of scope

- The rationale for two axes is not a step: It explains the separation, which the two children and the verbatim report keep. (source: "Reporting them separately stops one axis from masking the other")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/PinDiff` | coordinator | small | medium | `pinned`, `noDiff` |
| `CodeReview/FindSpec` | coordinator | small | medium | `specFound`, `specNotFound` |
| `CodeReview/FindStandards` | coordinator | small | medium | `standardsFound`, `noStandards` |
| `AxisReview/ReviewStandards` | standards-reviewer | normal | medium | `findingsReported`, `cleanReported` |
| `AxisReview/ReviewSpec` | spec-reviewer | normal | medium | `findingsReported`, `cleanReported` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1123 lines of JSON; 2 process(es), 13 leaves (5 agent), 15 states with composites;
- library: 46 generated files, 4950 lines; 18 generated paths.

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
  CodeReview->>CodeReview_agent: PinDiff (diffCommand, fixedPointRef, logCommand, repo)
  CodeReview_agent-->>CodeReview: PinDiff_rounds, branch, commits, notice
  CodeReview->>Person: AskFixedPoint: asks askFixedPoint
  Person-->>CodeReview: answers askFixedPoint
  CodeReview->>CodeReview_agent: FindSpec (branch, commits, repo, specPath, specPointer, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, axes, spec, specNote
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, foundFiles, standardsFiles
  CodeReview->>Person: AskSpec: asks askSpec
  Person-->>CodeReview: answers askSpec
  loop each item of vars.axes
    CodeReview->>+AxisReview: Reviews spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, smellBaseline, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (findings.md, commits, diffCommand, repo, smellBaseline, standardsFiles)
      AxisReview_agent-->>AxisReview: findings.md, ReviewStandards_rounds, findingCount, worstFinding
      AxisReview->>AxisReview_agent: ReviewSpec (findings.md, commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: findings.md, ReviewSpec_rounds, findingCount, worstFinding
      AxisReview->>Shared: Publish writes results/*.md
      AxisReview->>Shared: Publish writes results/*-summary.md
      Note over AxisReview: again: ReviewStandards —cleanReported→ Publish
      Note over AxisReview: again: ReviewSpec —findingsReported→ Publish
      Note over AxisReview: again: ReviewSpec —cleanReported→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | published (Reviews joins)
  end
  Shared-->>CodeReview: Aggregate reads results/spec-summary.md
  Shared-->>CodeReview: Aggregate reads results/spec.md
  Shared-->>CodeReview: Aggregate reads results/standards-summary.md
  Shared-->>CodeReview: Aggregate reads results/standards.md
  Note over CodeReview: again: AskFixedPoint —pointGiven→ PinDiff
  Note over CodeReview: again: FindStandards —noStandards→ Reviews
  Note over CodeReview: again: AskSpec —specPointed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
  Note over CodeReview: again: Reviews —axisUnreported→ Aggregate
```

