# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1475 lines) into 52 files (7248 lines). 21 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (AxisReview 12 pairs, 4 covering routes; CodeReview 37 pairs, 12 covering routes; 7 ms)
cases: ok (20 table leaves, 6531 cases, 16 from cases.json; 607 ms)
  paths-needed: 15 crossings, 15 covered, 0 no path checks; keep 2 of 22 paths: ask-spec-spec-located-asked-again, real-reviewed
  branches: 6 decision branches, 6 taken by a path
PASS       ask-point-no-point (notPinned)
PASS       ask-point-point-named-asked-again (reviewed)
PASS       ask-point-point-named (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-located-asked-again (reviewed)
PASS       ask-spec-spec-located (reviewed)
PASS       ask-spec-spec-unanswered-standards-only (reviewed)
PASS       axis-review-end-stopped-stopped-elsewhere (reviewed)
PASS       axis-review-review-spec-revise (reviewed)
PASS       axis-review-review-standards-revise (reviewed)
PASS       find-spec-check-failed (reviewed)
PASS       find-spec-failed (reviewed)
PASS       find-standards-check-failed (reviewed)
PASS       find-standards-failed (reviewed)
PASS       find-standards-no-standards (reviewed)
PASS       not-pinned (notPinned)
PASS       nothing-to-review (nothingToReview)
PASS       pin-check-failed (notPinned)
PASS       pin-failed (notPinned)
PASS       pin-revised (reviewed)
PASS       reviewed (reviewed)
  unproved  AxisReview: 3 of 12 pair(s) no path's trace takes, each on a covering route: ReviewSpec:failed, ReviewStandards:checkFailed, ReviewSpec:checkFailed
  unproved  CodeReview: 1 of 37 pair(s) no path's trace takes, each on a covering route: Review:childFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   CodeReview/AskPoint: noPoint → the end notPinned: sent as notPinned
EVENT   CodeReview/Pin: badRef → the end notPinned: sent as notPinned
EVENT   CodeReview/Pin: emptyDiff → the end nothingToReview: sent as nothingToReview
EVENT   CodeReview/Aggregate: aggregated → the end reviewed: sent as reviewed
EVENT   CodeReview/PinFailed: pinFailed → the end notPinned: sent as notPinned
EVENT   CodeReview/PinCheckFailed: pinCheckFailed → the end notPinned: sent as notPinned
EVENT   AxisReview/Publish: published → the end reported: sent as reported
```

## Findings

None is open. The compiler dropped 2 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `not-pinned` | `notPinned` | the shortest route to the end `notPinned` |
| `nothing-to-review` | `nothingToReview` | the shortest route to the end `nothingToReview` |
| `ask-point-point-named` | `reviewed` | `AskPoint` sends `pointNamed` back to `Pin` once |
| `ask-spec-spec-located` | `reviewed` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `find-spec-failed` | `reviewed` | `FindSpecFailed` sends `findSpecFailed` back to `AskSpec` once |
| `find-spec-check-failed` | `reviewed` | `FindSpecCheckFailed` sends `findSpecCheckFailed` back to `AskSpec` once |
| `find-standards-failed` | `reviewed` | `FindStandardsFailed` sends `findStandardsFailed` back to `Axes` once |
| `find-standards-check-failed` | `reviewed` | `FindStandardsCheckFailed` sends `findStandardsCheckFailed` back to `Axes` once |
| `pin-revised` | `reviewed` | the check sends a malformed answer back once: `Pin`, `FindSpec`, `FindStandards` |
| `ask-point-no-point` | `notPinned` | `AskPoint` sends `notPinned` (`noPoint`), declined |
| `pin-check-failed` | `notPinned` | `Pin` sends `checkFailed` |
| `pin-failed` | `notPinned` | `Pin` sends `failed` |
| `find-standards-no-standards` | `reviewed` | `FindStandards` sends `noStandards` |
| `axis-review-end-stopped-stopped-elsewhere` | `reviewed` | one AxisReview: `EndStopped` sends `stopped`, on the route of `review-report-missing` |
| `axis-review-review-standards-revise` | `reviewed` | one AxisReview: the check sends `ReviewStandards`'s malformed answer back once, on the route of `reviewed` |
| `axis-review-review-spec-revise` | `reviewed` | one AxisReview: the check sends `ReviewSpec`'s malformed answer back once, on the route of `reviewed` |
| `ask-spec-spec-unanswered-standards-only` | `reviewed` | `AskSpec` sends `specUnanswered` back to `FindStandards` once; there `Axes` sends `standardsOnly` |
| `ask-point-point-named-asked-again` | `reviewed` | `AskPoint` sends `pointNamed` back to `Pin` once; asked again first (a needed answer left blank, a cancel declined): `AskPoint` (speculative) |
| `ask-spec-spec-located-asked-again` | `reviewed` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AskSpec` (speculative) |

Notes:
- no writer of specState before it is read
- path review-report-missing dropped: not realizable by the generated data (Review: AxisReview has no end outside the join)
- path review-report-missing-none dropped: not realizable by the generated data (Review: AxisReview has no end outside the join)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `tracker-missing` | When no issue tracker was provided, does the review stop after telling the user to run `/setup-matt-pocock-skills`, or go on without the tracker? | Go on: skip the issue references, and tell the user in the report (and when asking for the spec) that no issue tracker was provided and that they can run `/setup-matt-pocock-skills`. The text says to tell them, not to stop, and only the first spec source depends on the tracker, so going on still serves the review's purpose. | assume | CodeReview: FindSpec's brief skips the issue references when trackerDoc is empty; AskSpec's message and the top of Aggregate's report.md tell the user. |
| `spec-unanswered` | When the user does not answer where the spec is, does the review go on without the Spec axis? | Go on with Standards only, reporting "no spec available". The text says "If the spec is missing, skip the Spec sub-agent and note this in the final report." No answer leaves the spec missing. | fact | CodeReview: AskSpec's specUnanswered goes on to FindStandards; Axes takes standardsOnly; Aggregate writes "no spec available". |
| `reviewer-stopped` | When one of the two sub-agents fails, is the other axis's report still presented? | Present what there is, saying which axis has no report and that its sub-agent failed, so it is not read as a pass or as having no findings. This is practice, not text: the two axes are deliberately separate, so one failing does not invalidate the other. | fact | CodeReview: Review's reportMissing and childFailed go to Aggregate, whose section and summary line name the axis whose sub-agent failed. |

## Outside systems and their fakes

- repository: The git repository whose changes are reviewed. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- issue tracker: The tracker holding the issues the commits refer to. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- Without a spec the Spec sub-agent is not started, and the report itself says "no spec available": Step 2 has the sub-agent skip and report it, step 4 skips the sub-agent: both give the reader the same line. (source: "If the spec is missing, skip the Spec sub-agent and note this in the final report.")
- Each sub-agent's fresh context is the engine's: each axis is a child run whose agent sees only its parameters: No step is needed for it. (source: "Start every sub-agent with a fresh context window.")
- The reports are presented verbatim, never cleaned: The source allows either, and code composing them cannot merge or rerank findings. (source: "verbatim or lightly cleaned")
- The smell baseline stands in full in the Standards reviewer's brief: It is a fixed text the reviewer has no other access to. (source: "**plus the smell baseline from step 3** pasted in full")
- When the search for standards stops, the review goes on with the smell baseline and the report says so: The baseline applies even when a repository documents nothing. (source: "applies even when a repo documents nothing")

## Out of scope

- When to use the skill: It says when a run is started, which the caller decides. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to "review since X"")
- Why two axes: It explains the design and asks for no work; the separate children and headings carry it. (source: "Reporting them separately stops one axis from masking the other.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | review lead | small | low | `pinned`, `badRef`, `emptyDiff` |
| `CodeReview/FindSpec` | review lead | normal | medium | `specFound`, `specNotFound` |
| `CodeReview/FindStandards` | review lead | small | low | `standardsListed`, `noStandards` |
| `AxisReview/ReviewStandards` | standards reviewer | normal | medium | `standardsReviewed` |
| `AxisReview/ReviewSpec` | spec reviewer | normal | medium | `specReviewed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1475 lines of JSON; 2 process(es), 20 leaves (5 agent), 24 states with composites;
- library: 52 generated files, 7248 lines; 21 generated paths.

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
  CodeReview->>CodeReview_agent: Pin (point, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, commits, diffCommand, diffSummary, pointCommit, problem
  CodeReview->>role_user: AskPoint: asks askPoint
  role_user-->>CodeReview: answers askPoint
  Note over CodeReview: again: AskPoint —pointNamed→ Pin
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, point, repo, sentFindSpec, specLocation, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, sentFindSpec, specSearched, specState
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  Note over CodeReview: again: FindSpecCheckFailed —findSpecCheckFailed→ AskSpec
  Note over CodeReview: again: FindSpecFailed —findSpecFailed→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, standardsFiles, standardsNote
  loop each item of vars.axes
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, spec, maxWords)
      AxisReview->>AxisReview_agent: ReviewStandards (findings.md, commits, diffCommand, maxWords, repo, sentReviewStandards, standardsFiles)
      AxisReview_agent-->>AxisReview: findings.md, ReviewStandards_rounds, findings, sentReviewSpec, sentReviewStandards, worst
      AxisReview->>AxisReview_agent: ReviewSpec (findings.md, commits, diffCommand, maxWords, repo, sentReviewSpec, spec)
      AxisReview_agent-->>AxisReview: findings.md, ReviewSpec_rounds, findings, sentReviewSpec, sentReviewStandards, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes reports/*-summary.md
      Note over AxisReview: again: ReviewStandards —failed→ EndStopped
      Note over AxisReview: again: ReviewSpec —specReviewed→ Publish
      Note over AxisReview: again: ReviewSpec —checkFailed→ EndStopped
      Note over AxisReview: again: ReviewSpec —failed→ EndStopped
    AxisReview-->>-CodeReview: reported | stopped (Review joins)
  end
  Shared-->>CodeReview: Aggregate reads reports/spec-summary.md
  Shared-->>CodeReview: Aggregate reads reports/spec.md
  Shared-->>CodeReview: Aggregate reads reports/standards-summary.md
  Shared-->>CodeReview: Aggregate reads reports/standards.md
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: SpecSource —specUnanswered→ FindStandards
  Note over CodeReview: again: FindStandards —noStandards→ Axes
  Note over CodeReview: again: Axes —standardsOnly→ Review
  Note over CodeReview: again: FindStandardsCheckFailed —findStandardsCheckFailed→ Axes
  Note over CodeReview: again: FindStandardsFailed —findStandardsFailed→ Axes
  Note over CodeReview: again: Review —reportMissing→ Aggregate
  Note over CodeReview: again: Review —childFailed→ Aggregate
```

