# RESULT: code-review

The source, a two-axis code-review skill, is a library of two processes. Every leaf is an events table; there is no trigger or handler code.

The Designer ran the check three times: the first found `MAPPING.md` missing and three declaration warnings, the second had missing cases and three smoke paths not ending, the third had no hard finding and three failing smoke paths (see "Findings left"). No path was run with a real agent.

## Processes

### `CodeReview`

The run: reviews the committed changes between HEAD and a fixed point along two axes, Standards and Spec, and writes `review.md`.

| State | What it does |
| --- | --- |
| `CheckTracker` | decision: was a tracker document given? |
| `CheckFixedPointGiven` | decision: was a fixed point given? |
| `AskFixedPoint` | form: the user supplies the fixed point |
| `PinFixedPoint` | agent (`small`, `low`): resolves the fixed point, captures the diff command and the commit list |
| `FindSpec` | agent: searches the sources in the source's order |
| `AskSpec` | form: the user names the spec's place or says there isn't one |
| `ListStandards` | agent: lists the files that document how code should be written |
| `Review` | spawns `AxisReview` once per axis, at the same time, and joins them |
| `Aggregate` | agent: counts each report's findings, names the worst issue within each axis |
| `Present` | composes `review.md` from the two reports and the summary line |

Ends: `reported`, `badRef`, `emptyDiff`, `setupNeeded`, `cancelled`, and the engine's `failed`. `reported` leaves `review.md`; the other named ends leave `notice`, what the user is told; `failed` leaves only the engine's reason.

### `AxisReview`

One review by one sub-agent with a fresh context, spawned by `Review`. It spawns nothing.

| State | What it does |
| --- | --- |
| `SelectAxis` | decision on the parameter `axis` |
| `ReviewStandards` | agent: the Standards brief and the smell baseline |
| `ReviewSpec` | agent: the Spec brief |
| `PublishReport` | writes the report to `reviews/<axis>.md` in the shared data |
| `EndWithoutReport` | ends a failed review without a report |

Ends: `published`, `notReported`.

Agent states run at `normal`, `medium` unless the table says otherwise.

## Owner answers

| Question | Answer that held | Honoured by |
| --- | --- | --- |
| q1 (assumption) | Stop when no tracker was provided: check it first and tell the user to run `/setup-matt-pocock-skills`. A tracker provided but no issue referenced carries on with the other sources. | `CheckTracker` is the first state; its rule `setupNeeded` sets `notice`. `FindSpec` goes on from `issue` to `argument` and `file`. |
| q2 (assumption) | When one review fails, still report the other, with a clear note under the failed axis's heading; the summary says it was not reviewed; no automatic retry. When no sub-agent returns a report, the run fails. | `AxisReview` routes `failed` to `EndWithoutReport`, and its agent states have no `rounds`. `Review` leaves by `reviewed` with at least one report, else by `failed`. `Present` writes the note and the summary's words. |
| q3 (assumption) | Dismissing the spec question cancels the review; only the explicit statement that there isn't a spec goes on without one. | `AskSpec`: a decline is `cancelled`, the answer `noSpec` goes to `ListStandards`. |

## Ambiguities and decisions

| Sentence or gap | Reading taken |
| --- | --- |
| No spec: step 2 has the Spec sub-agent "skip and report "no spec available"", step 4 says "skip the Spec sub-agent and note this in the final report" | Step 4: the sub-agent is not started. `Present` writes step 2's words under `## Spec`. |
| "work-in-progress changes" against `git diff <fixed-point>...HEAD` | The exact command: only committed work is reviewed. |
| "A bad ref or empty diff should fail here": ask again or end? | The run ends, also when the ref came from the form. |
| An issue reference and a path the user passed | "in this order": the issue comes first. |
| A spec source that cannot be read | It holds no spec: noted in `tried`, and the search goes on. |
| Several issues referenced | All that can be fetched are the spec together. |
| The place the user named holds no spec | The user is asked again, shown what was tried, without limit. |
| "verbatim or lightly cleaned" | Verbatim. |
| "this skill aggregates": one step in the source, two states here | An agent supplies the counts and the worst issues; `Present` composes the file from data, so findings cannot be merged or reranked. |
| "Speculative Generality … needs the spec doesn't have", though the Standards prompt gets no spec | Judged from the diff and the commits. |
| "Under 400 words" | Kept in the briefs, not checked: the source gives no route for a longer report. |
| No standards documented | The Standards review runs on the smell baseline alone. |
| The role `reviewer` | Name assumed for the skill's main agent. |
| Malformed output of `PinFixedPoint`, `FindSpec`, `ListStandards` or `Aggregate` | Sent back, three calls in all, then `failed`. The source sets no bound. |

## Outside resources

All are only read.

| Resource | Parameter | Fake |
| --- | --- | --- |
| git repository | `repo` | built by `fixtures/setup.sh`: `repos/orders` (standards files, a commit closing issue 45) and `repos/plain` (no standards, no issue reference, no spec file) |
| issue tracker, through its document | `trackerDoc` | `fixtures/tracker/issue-tracker.md`, `fixtures/tracker/issues/45.md` |

A spec at a URL the user names has no fake.

## Departures

- **Git commands.** A table cannot run `git rev-parse`, `git diff` or `git log`. The agent state `PinFixedPoint` runs them, and its rules check what it returns: a full SHA, changed files, commits, and the fixed point followed by `...HEAD` in the diff command. The routes are the source's. The rules cannot tell whether the agent reported git's output truthfully.

## Findings left

Contested, from the check:

- **Smoke `setupNeeded`** (got `reported`): all generated paths of a process share one start-parameter set, and this end needs `trackerDoc` absent.
- **Smoke `badRef`** (ends on `badRef`, by another route): its generated route goes through `AskFixedPoint`, which needs `fixedPoint` absent.
- **Smoke `cancelled`** (got `reported`): the same conflict. This path and `badRef` passed in the Designer's second check run, with `fixedPoint` left out; it is set now so that `reported`, the path running the children and `Present`, passes.

The Reviewer judged these reasons fair and none a fault of the library.

Open, from the Reviewer, all minor and optional; the accepted chart was left as reviewed:

- **No hand paths delivered** for `setupNeeded`, `AskFixedPoint`, `noSpec` and one failed review. This process writes no path files by hand.
- **An unreadable tracker document is not noticed.** `CheckTracker` tests only that `trackerDoc` is not blank. If the document is missing, `FindSpec` skips the issue and may take a later source, and `review.md` does not say so. Owner answer q1 wanted to avoid missing the issue silently, so this is the finding most worth settling.
- **An empty report reads like a defect in the run log.** The review ends in an engine failure, not an event of its own. The behaviour is as intended: no retry, and the other axis is still reported.

## Untested

- **Real agents.** Whether they find the right spec and standards files, review well, keep to 400 words, cite and quote as the briefs ask, and count findings correctly. The stand-ins return fixed answers.
- **Real outside systems.** A real tracker's workflow, a URL as the spec, large diffs. `fixtures/setup.sh` was run once by hand and its repositories answered the git commands as expected, but no agent has worked on them.
- **Not covered by the delivered smoke paths:** `setupNeeded`, no spec, a spec the user locates, a dismissed spec question, one failed review, both failed. The Reviewer reports that scripted paths for these ended as expected in a throwaway copy; those paths are not in `paths/`.
- **Data hand-offs.** The check lists 17 crossings that no path's checks inspect. The `reported` path passes through many of them, but asserts only its route and end.
- **`failed`** from `PinFixedPoint`, `FindSpec`, `ListStandards` or `Aggregate`: proved as routes only.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (AxisReview 8 pairs, 2 covering routes; CodeReview 29 pairs, 13 covering routes)
cases: ok (15 table leaves, 10386 cases, 6 from cases.json)
paths-needed: 17 crossings, 17 no path checks
dataflow: ok (37 required reads checked on every route)
smoke: 5 path(s) generated: smoke-CodeReview-reported, smoke-CodeReview-badRef, smoke-CodeReview-cancelled, smoke-CodeReview-emptyDiff, smoke-CodeReview-setupNeeded
  NEEDED      AxisReview: file report.md (ReviewStandards, ReviewSpec → PublishReport): no path checks it where it is used
  NEEDED      CodeReview: var fixedPoint (AskFixedPoint → PinFixedPoint): no path checks it where it is used
  NEEDED      CodeReview: var diffCommand (PinFixedPoint → Review): no path checks it where it is used
  NEEDED      CodeReview: var commits (PinFixedPoint → FindSpec, Review): no path checks it where it is used
  NEEDED      CodeReview: var hasSpec (FindSpec, AskSpec → Review, Present): no path checks it where it is used
  NEEDED      CodeReview: var specTried (FindSpec → AskSpec): no path checks it where it is used
  NEEDED      CodeReview: var specLocation (FindSpec → Review): no path checks it where it is used
  NEEDED      CodeReview: var specText (FindSpec → Review): no path checks it where it is used
  NEEDED      CodeReview: var specAnswer (AskSpec → FindSpec): no path checks it where it is used
  NEEDED      CodeReview: var standards (ListStandards → Review): no path checks it where it is used
  NEEDED      CodeReview: var standardsReport (Review → Aggregate, Present): no path checks it where it is used
  NEEDED      CodeReview: var specReport (Review → Aggregate, Present): no path checks it where it is used
FAIL       smoke-CodeReview-badRef (route CheckFixedPointGiven:fixedPointMissing: not found after CheckTracker;route AskFixedPoint:fixedPointSupplied: not found after CheckTracker)
FAIL       smoke-CodeReview-cancelled (expected cancelled, got reported)
PASS       smoke-CodeReview-emptyDiff (emptyDiff)
PASS       smoke-CodeReview-reported (reported)
FAIL       smoke-CodeReview-setupNeeded (expected setupNeeded, got reported)
mapping: ok
hard: 0
advisory: 3
  smoke: FAIL       smoke-CodeReview-badRef (route CheckFixedPointGiven:fixedPointMissing: not found after CheckTracker;route AskFixedPoint:fixedPointSupplied: not found after CheckTracker) (logs/check/smoke-CodeReview-badRef.txt)
  smoke: FAIL       smoke-CodeReview-cancelled (expected cancelled, got reported) (logs/check/smoke-CodeReview-cancelled.txt)
  smoke: FAIL       smoke-CodeReview-setupNeeded (expected setupNeeded, got reported) (logs/check/smoke-CodeReview-setupNeeded.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor Person
  participant Shared as Run's shared data
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, diffCommand, notice, resolvedTo
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  CodeReview->>CodeReview_agent: FindSpec (commits, fixedPoint, repo, specAnswer, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, hasSpec, specLocation, specText, specTried, tried
  CodeReview->>CodeReview_agent: ListStandards (repo)
  CodeReview_agent-->>CodeReview: ListStandards_rounds, named, standards
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  Shared-->>CodeReview: Review reads reviews/spec.md
  Shared-->>CodeReview: Review reads reviews/standards.md
  loop each item of vars.hasSpec ? ["standards", "spec"] : ["standards"]
    CodeReview->>+AxisReview: Review spawns AxisReview (axis, repo, diffCommand, commits, standards, specLocation, specText)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: report.md
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, specLocation, specText)
      AxisReview_agent-->>AxisReview: report.md
      AxisReview->>Shared: PublishReport writes reviews/*.md
      Note over AxisReview: again: ReviewSpec —specReported→ PublishReport
      Note over AxisReview: again: ReviewSpec —failed→ EndWithoutReport
    AxisReview-->>-CodeReview: published | notReported (Review joins)
  end
  CodeReview->>CodeReview_agent: Aggregate (specReport, standardsReport)
  CodeReview_agent-->>CodeReview: Aggregate_rounds, specFindings, specWorst, standardsFindings, standardsWorst
  Note over CodeReview: again: AskFixedPoint —fixedPointSupplied→ PinFixedPoint
  Note over CodeReview: again: AskSpec —specLocated→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ ListStandards
```

## Review

Verdict: `accepted`.

- **design** The three smoke FAILs (badRef, cancelled, setupNeeded) are not library faults: the generated paths share the one parameter set of processes/cases.json `_params`, and the contested reasons are fair. In a throwaway copy of the library, scripted paths with their own parameters ended as expected for setupNeeded, AskFixedPoint answered, noSpec, a spec located by the user, a dismissed spec question (cancelled), one failed review and both reviews failed. Declining AskFixedPoint was not run. These paths are not in the delivered paths/ folder. Fix: Optional: add hand paths with their own `params` to paths/ for setupNeeded, AskFixedPoint, noSpec and one failed review. (minor)
- **design** CodeReview/CheckTracker only tests that trackerDoc is not blank. A path to a missing file passes, and FindSpec then treats the referenced issue as not fetchable and goes on to the next source. If a later source holds a spec, review.md does not say the issue was skipped. This follows the analysis' reading, but owner answer q1 wanted to avoid silently missing the issue. Fix: Optional: have FindSpec's `issue` detail shown in review.md when a referenced issue could not be fetched, or end setupNeeded when the tracker document cannot be read. (minor)
- **design** AxisReview: an empty report makes ReviewStandards or ReviewSpec fail with an engine 'code error' (no event of the table holds) rather than a named event. The behaviour is right (no retry, the other axis is still reported), but the run log reads like a defect. Fix: Optional: add an explicit event for an empty report, routed to EndWithoutReport. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 3 advisory finding(s).
