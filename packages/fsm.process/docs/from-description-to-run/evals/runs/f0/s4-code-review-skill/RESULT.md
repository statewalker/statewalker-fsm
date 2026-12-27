# RESULT

Verified: 2 process(es) compiled by the Formalize3 compiler from `model.json` (1459 lines) into 46 files (5702 lines). 16 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: AxisReview, CodeReview
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/CodeReview/process.fsm.json: FindSpec.trackerDown "The tracker did not answer, and the lead found no spec elsewhere." joins two facts ("and the lead found"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (AxisReview 11 pairs, 6 covering routes; CodeReview 35 pairs, 14 covering routes; 7 ms)
cases: ok (16 table leaves, 9298 cases, 19 from cases.json; 702 ms)
  paths-needed: 15 crossings, 14 covered, 1 no path checks; keep 3 of 17 paths: ask-spec-spec-located, find-standards-check-failed, real-reviewed
  NEEDED      CodeReview: parameter reportWordLimit of AxisReview (Reviews → AxisReview/ReviewStandards, AxisReview/ReviewSpec): no path checks it where it is used
  branches: 8 decision branches, 7 taken by a path
  BRANCH      CodeReview/AnyReport:noReport: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       ask-point-no-fixed-point (noFixedPoint)
PASS       ask-point-point-supplied (reviewed)
PASS       ask-spec-no-spec-2 (reviewed)
PASS       ask-spec-no-spec (reviewed)
PASS       ask-spec-spec-located (reviewed)
PASS       empty-diff (emptyDiff)
PASS       find-spec-tracker-down (reviewed)
PASS       find-standards-check-failed (stepFailed)
PASS       find-standards-failed (stepFailed)
PASS       find-standards-no-standards (reviewed)
PASS       no-fixed-point (noFixedPoint)
PASS       pin-revised (reviewed)
PASS       reviewed (reviewed)
PASS       reviews-report-missing (reviewed)
PASS       setup-needed (setupNeeded)
PASS       step-failed (stepFailed)
  unproved  AxisReview: 4 of 11 pair(s) no path's trace takes, each on a covering route: ReviewStandards:failed, ReviewSpec:revise, ReviewSpec:failed, ReviewSpec:checkFailed
  unproved  CodeReview: 7 of 35 pair(s) no path's trace takes, each on a covering route: FixedPoint/Pin:failed, FixedPoint/AskPoint:reask, SpecSource/FindSpec:failed, SpecSource/AskSpec:reask, Reviews:childFailed, SpecSource/FindSpec:checkFailed, AnyReport:noReport
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   CodeReview: the end noReport has no generated path the replay realizes (see logs/compile.json notes: give the decisions and outcomes on its route examples that agree, or order outcomes so the first leads there)
COVER   CodeReview/AnyReport: no generated path sends noReport: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   AxisReview/ReviewStandards: failed → the end notCompleted: sent as notCompleted
EVENT   AxisReview/ReviewStandards: checkFailed → the end notCompleted: sent as notCompleted
EVENT   AxisReview/ReviewSpec: failed → the end notCompleted: sent as notCompleted
EVENT   AxisReview/ReviewSpec: checkFailed → the end notCompleted: sent as notCompleted
```

## Findings

- contested `cover:CodeReview`: the end noReport has no generated path the replay realizes (see logs/compile.json notes: give the decisions and outcomes on its route examples that agree, or order outcomes so the first leads there) The writer's reason: It can happen, and the owner asked for it ("if no report comes back at all, the review fails"): the only axis run, or both, end notCompleted. The generated routes do not show it: the shortest way in has every review return, and the one through reportMissing has only the first of two fail, so reportsReturned is 2 or 1; the one through childFailed does send noReport, but it was built to expect reviewed and is dropped (logs/compile.json). It is counted from the shared reports, so no example can set it to 0. The branch is kept, and no generated path tests it.
- contested `cover:CodeReview/AnyReport`: no generated path sends noReport: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: It can happen, and the owner asked for it ("if no report comes back at all, the review fails"): the only axis run, or both, end notCompleted. The generated routes do not show it: the shortest way in has every review return, and the one through reportMissing has only the first of two fail, so reportsReturned is 2 or 1; the one through childFailed does send noReport, but it was built to expect reviewed and is dropped (logs/compile.json). It is counted from the shared reports, so no example can set it to 0. The branch is kept, and no generated path tests it.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `reviewed` | `reviewed` | the shortest route to the end `reviewed` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `no-fixed-point` | `noFixedPoint` | the shortest route to the end `noFixedPoint` |
| `empty-diff` | `emptyDiff` | the shortest route to the end `emptyDiff` |
| `step-failed` | `stepFailed` | the shortest route to the end `stepFailed` |
| `ask-point-point-supplied` | `reviewed` | `AskPoint` sends `pointSupplied` back to `Pin` once |
| `ask-spec-spec-located` | `reviewed` | `AskSpec` sends `specLocated` back to `FindSpec` twice, the second round with the same answers |
| `ask-spec-no-spec` | `reviewed` | `AskSpec` sends `noSpec` back to `FindStandards` once |
| `find-standards-check-failed` | `stepFailed` | `FindStandards` sends `checkFailed` back to `TellInvalid` once |
| `find-standards-failed` | `stepFailed` | `FindStandards` sends `failed` back to `TellFailed` once |
| `pin-revised` | `reviewed` | the check sends a malformed answer back once: `Pin`, `FindSpec`, `FindStandards` |
| `ask-point-no-fixed-point` | `noFixedPoint` | `AskPoint` sends `noFixedPoint`, declined |
| `find-spec-tracker-down` | `reviewed` | `FindSpec` sends `trackerDown` |
| `ask-spec-no-spec-2` | `reviewed` | `AskSpec` sends `noSpec`, declined |
| `find-standards-no-standards` | `reviewed` | `FindStandards` sends `noStandards` |
| `reviews-report-missing` | `reviewed` | `Reviews` sends `reportMissing` |

Notes:
- no writer of reportsReturned before it is read
- path no-report dropped: not realizable by the generated data (AnyReport sends reviewed, not noReport)
- path reviews-child-failed dropped: not realizable by the generated data (AnyReport sends noReport, not reviewed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `trackerMissing` | When no issue tracker was provided, does the review stop once the user is told to run /setup-matt-pocock-skills, or go on without the tracker? | Stop: the user runs the setup and asks again. The text treats the tracker as a precondition ("The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`") but does not say outright that the run stops. Stopping is preferred because without the tracker the Spec axis could miss the originating issue, which is the first place to look for the spec. | assume | CodeReview.TrackerGiven: setupNeeded ends the run at setupNeeded, with problem naming the setup to run (as built). |
| `agent-failure:CodeReview.steps[Pin,FindSpec,FindStandards].next.failed` | when an agent step of CodeReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Pin (after acting on repository); FindSpec (after acting on repository, issue tracker); FindStandards (after acting on repository) | End the run failed for all three, telling the user which step failed and why; nothing needs a separate hand-off, since no review has been produced yet and these steps only read. Pin: the text requires that a bad ref or empty diff "should fail here". FindSpec: a failure of the step itself ends the run, but finding no spec, or an unreachable tracker, is not a failure and follows the ask-the-user path. FindStandards: the Standards review cannot be trusted without the repo's documented standards; a repo that documents none is a valid empty result, not a failure. | assume | CodeReview: failed and checkFailed of Pin, FindSpec and FindStandards go to TellFailed and TellInvalid, which write failure.md from stage, then the end stepFailed; specNotFound and trackerDown go to AskSpec, noStandards to Reviews. |
| `trackerDown` | When a commit names an issue but the tracker does not answer and no other place holds a spec, what happens? | Ask the user where the spec is, mentioning that the named issue could not be fetched. The text says "If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available"." | fact | CodeReview.FindSpec: trackerDown sets trackerNote to say the issue could not be fetched, and AskSpec shows it with where the lead looked. |
| `agent-failure:AxisReview.steps[ReviewStandards,ReviewSpec].next.failed` | when an agent step of AxisReview fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? ReviewStandards (after acting on repository); ReviewSpec (after acting on repository) | Neither should fail the whole run on its own. For both ReviewStandards and ReviewSpec, keep the other axis's report and state under the failed axis's heading that its review did not complete (never present it as having no findings). The run fails only if no axis that was run returns a report. This is because the two axes are deliberately independent. | assume | AxisReview: failed and checkFailed of both reviews go to the end notCompleted; CodeReview.Reviews routes reportMissing and childFailed to Aggregate, which says under the heading that the review did not complete; AnyReport ends at noReport when none came back. |
| `subAgentFails` | When one of the two sub-agents fails to return a report, what happens to the review? | Report the other axis and note the missing report under its heading, because the axes are deliberately separate so that neither depends on the other. If no report comes back at all, the review fails. | assume | CodeReview.Aggregate notes the missing report under its heading; CodeReview.AnyReport ends at noReport when no report came back. |

## Outside systems and their fakes

- repository: The git repository under review, read with git at the path the repository parameter gives. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repository`.
- issue tracker: The tracker holding the originating issues, read as its tracker doc says. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- failure.md names the failed step and the kind of failure (its agent could not work, or its answers did not pass the check); the agent's own error text stays in the run's record: The model's expressions cannot read a failed step's error, so the nearest reading names the step and the cause it can tell. (source: "A bad ref or empty diff should fail here")
- The end noReport is kept without a generated path: It can happen, and the owner asked for it ("if no report comes back at all, the review fails"): the only axis run, or both, end notCompleted. The generated routes do not show it: the shortest way in has every review return, and the one through reportMissing has only the first of two fail, so reportsReturned is 2 or 1; the one through childFailed does send noReport, but it was built to expect reviewed and is dropped (logs/compile.json). It is counted from the shared reports, so no example can set it to 0. The branch is kept, and no generated path tests it. (source: "aggregate the reports they return")
- The branch noReport of AnyReport is kept without a generated path: It can happen, and the owner asked for it ("if no report comes back at all, the review fails"): the only axis run, or both, end notCompleted. The generated routes do not show it: the shortest way in has every review return, and the one through reportMissing has only the first of two fail, so reportsReturned is 2 or 1; the one through childFailed does send noReport, but it was built to expect reviewed and is dropped (logs/compile.json). It is counted from the shared reports, so no example can set it to 0. The branch is kept, and no generated path tests it. (source: "aggregate the reports they return")

## Assumptions and ambiguities

- Each sub-agent returns its own number of findings and its worst issue, and code writes the summary line from them: The source asks for the totals and the worst issue per axis without saying who counts; the reports then stay verbatim and no one compares the axes. (source: "total findings per axis, and the worst issue _within each axis_ (if any)")
- A user who declines to say where the spec is counts as saying there is none: The source reviews without a spec when the user has none to give; the Standards axis does not need it. (source: "If they say there isn't one")
- A user who declines to give a fixed point ends the review as a fixed point that does not resolve does: Without one there is no diff to review. (source: "If they didn't specify one, ask for it")

## Out of scope

- When the skill is to be used (its name, its description, "review since X"): It is how the caller picks this process, before it starts. (source: "Use when the user wants to review a branch, a PR, work-in-progress changes")
- The section on why there are two axes: It gives the reason for the design and asks for no work; the separate children and the unmerged report carry it. (source: "Reporting them separately stops one axis from masking the other")
- Calling the sub-agents in the foreground, each with a fresh context window: It is the source's own runtime: here each axis is a child process with its own agent call, given only its parameters, and the join waits for both. (source: "Start every sub-agent with a fresh context window")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `CodeReview/Pin` | lead | small | low | `pinned`, `noFixedPoint`, `emptyDiff` |
| `CodeReview/FindSpec` | lead | normal | medium | `specFound`, `specNotFound`, `trackerDown` |
| `CodeReview/FindStandards` | lead | normal | medium | `standardsListed`, `noStandards` |
| `AxisReview/ReviewStandards` | standards reviewer | big | high | `reviewWritten` |
| `AxisReview/ReviewSpec` | spec reviewer | big | high | `reviewWritten` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1459 lines of JSON; 2 process(es), 16 leaves (5 agent), 20 states with composites;
- library: 46 generated files, 5702 lines; 16 generated paths.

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
  CodeReview->>CodeReview_agent: Pin (fixedPoint, repository)
  CodeReview_agent-->>CodeReview: Pin_rounds, commits, diffCommand, diffStat, fixedPointSha, problem, stage
  CodeReview->>role_user: AskPoint: asks askPoint
  role_user-->>CodeReview: answers askPoint
  Note over CodeReview: again: AskPoint —pointSupplied→ Pin
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (commits, repository, specPath, specWhere, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, spec, specSearch, stage, trackerNote
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  Note over CodeReview: again: FindSpec —trackerDown→ AskSpec
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  CodeReview->>CodeReview_agent: FindStandards (repository)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, standardsFiles, standardsList
  loop each item of vars.spec == "" ? ["standards"] : ["standards", "spec"]
    CodeReview->>+AxisReview: Reviews spawns AxisReview (axis, repository, diffCommand, commits, standardsFiles, smellBaseline, spec, reportWordLimit)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, reportWordLimit, repository, smellBaseline, standardsFiles)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, reportWordLimit, repository, spec)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes reports/*-summary.md
      Note over AxisReview: again: ReviewSpec —reviewWritten→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | reported (Reviews joins)
  end
  Shared-->>CodeReview: Aggregate reads reports/spec-summary.md
  Shared-->>CodeReview: Aggregate reads reports/spec.md
  Shared-->>CodeReview: Aggregate reads reports/standards-summary.md
  Shared-->>CodeReview: Aggregate reads reports/standards.md
  Note over CodeReview: again: SpecSource —checkFailed→ TellInvalid
  Note over CodeReview: again: SpecSource —failed→ TellFailed
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: FindStandards —noStandards→ Reviews
  Note over CodeReview: again: FindStandards —checkFailed→ TellInvalid
  Note over CodeReview: again: FindStandards —failed→ TellFailed
  Note over CodeReview: again: Reviews —reportMissing→ Aggregate
  Note over CodeReview: again: Reviews —childFailed→ Aggregate
```

