# RESULT

The agent skill `code-review` as a process library: a two-axis review (Standards, Spec) of the diff between `HEAD` and a fixed point. The Reviewer accepted it with two minor findings left. The Designer ran the check six times (four on the first visit, two after the send-back), each including one `validate --strict`. No real agent has run the library.

## Processes

- **`CodeReview`** (top process): checks that the review can start, finds the spec and the standards, starts the reviewers, reports side by side in `review.md`. It spawns `AxisReview`, one child per axis.
  - `Preconditions`: `CheckTracker` (decision), `CheckFixedPoint` (decision), `AskFixedPoint` (form), `PinFixedPoint` (agent).
  - `SpecSource`: `FindSpec` (agent), `AskSpec` (form), `ReadSpec` (agent).
  - `FindStandards` (agent).
  - `ReviewAxes` (spawn and join).
  - `Aggregate`: `PickWorst` (agent: the worst issue of each axis), `Compose` (writes `review.md`).
  - Ends: `reported`, `setupNeeded`, `badRef`, `emptyDiff`, `cancelled`, `failed`.
  - Start parameters: `repo` (required), `trackerDoc`, `fixedPoint`, `specPath`.
- **`AxisReview`** (child): one axis, reviewed with a fresh context. `PickAxis` (decision), `ReviewStandards` or `ReviewSpec` (agents), `Publish` (hands the report back), `NoReport`. Ends: `reported`, `notDone`. It spawns nothing.

Every leaf is an events table in the chart; there is no trigger or handler code.

## Owner answers

| question | answer that held | honoured by |
| --- | --- | --- |
| q1: no issue tracker | stop first; tell the User to run `/setup-matt-pocock-skills`; review nothing | `CheckTracker`, the first state: `setupNeeded` sets `notice` and ends the run |
| q2: a bad ref or an empty diff | end there and say which; no second ask | `PinFixedPoint`: `badRef` and `emptyDiff` set `notice` and end the run |
| q3: the place the User gives cannot be read | ask again, naming it, without limit; never taken as no spec | `ReadSpec` `specUnreadable` goes back to `AskSpec`, whose form names `unreadablePlace` |
| q4: one reviewer fails | report the axis that returned; say that the other failed and gave no result; fail only when neither reports | `AxisReview/NoReport` ends the child on `notDone`; `ReviewAxes` leaves on `reviewed` with at least one report, else on `failed`; `Compose` words the failed axis under its heading and in the summary |
| q5: the spec question dismissed | go on without a spec | `AskSpec` `declined` empties `spec` and goes to `FindStandards` |
| q6: an issue cannot be fetched | search the next place; name the issue in the form and in the report | `FindSpec` records it in `tried` and `unfetchedIssues`; `AskSpec`'s form and `Compose` name it |

## Ambiguities and decisions

- **No spec: who says so.** Step 2 has the Spec sub-agent "skip and report"; step 4 says to "skip the Spec sub-agent and note this in the final report". Taken: step 4, the more specific. The reviewer is not started; `Compose` writes step 2's words, "no spec available".
- **An issue and a path passed by the User.** The source's order decides: the issue wins.
- **Several issues referred to.** Not settled by the source. Taken: those stating what the change must do form the spec together.
- **"matching the branch name or feature".** No rule given. Taken: the agent judges; when unsure it finds nothing and the User is asked.
- **The path passed at the start cannot be read.** Taken: the search goes on, and `AskSpec` names the path.
- **"verbatim or lightly cleaned".** Taken: verbatim. `Compose` copies each report whole, so no finding can be lost, merged or reranked.
- **"Under 400 words".** Taken as binding on each reviewer: a longer report is sent back, at most three calls in all. After that the axis counts as failed.
- **An agent's output in the wrong form.** The source sets no bound. Taken: three calls, then the agent has failed.
- **Quoting a spec line for scope creep**, which has none of its own. Taken: the line the behaviour goes beyond.
- **Speculative Generality speaks of "needs the spec doesn't have".** The Standards Reviewer still gets no spec, as the source's list for its prompt has none.
- **"work-in-progress changes" in the skill's description.** The given diff command sees commits only, so uncommitted work is not reviewed.
- **The User gives no fixed point.** The source names no end. Taken: `cancelled`.
- **Role names.** "Review Lead" (the agent running the skill) is assumed.
- **Out of scope:** when the source's runtime loads the skill, "in the foreground", the "Why two axes" rationale, and running `/setup-matt-pocock-skills`.

## Outside resources

| resource | given by | fake |
| --- | --- | --- |
| the Git repository under review, only read | `repo` | `fixtures/setup.sh` builds `repo`: `main` and a branch of three commits. From `main` they refer to #42 and #99, from `HEAD~2` to #99 only, from `HEAD~1` to no issue; from `HEAD` the diff is empty |
| the issue tracker, only read | `trackerDoc`, the path of the "tracker doc" the source refers to without giving it | `fixtures/tracker/`: `issue-tracker.md` and `issues/42.md`; #99 is absent, so it cannot be fetched |

## Departures

- The tables cannot see the repository or the tracker. That `namedFiles` and `tried` are complete, and that the pinned commit, files and commit list are real, rests on the agents; the tables check form and consistency.
- `PinFixedPoint` is an agent, where the Analyst's model has code: a table cannot run Git.
- The word limit counts words between spaces, the quoted lines included.
- The check on quotes counts quote lines; it does not compare them with the diff or the spec.

## Findings left

- **`smoke-CodeReview-setupNeeded` fails (contested; the Reviewer found this fair).** The route needs `trackerDoc` left out. It is a `$FIXTURES` value in `cases.json` `_params`, which the check never drops. The end is proved by the route check and `CheckTracker`'s rule case "no tracker".
- **`notice` is not a root cell (open, minor).** It is an output of `CodeReview` and of `Preconditions`, but `cli scopes` shows it as local to `Preconditions`, and it is not verified that the process result carries it. `MAPPING.md` calls it an output of `CodeReview`. The Reviewer's fix, not applied since the library is reported as judged: add `notice` to the root's `cells.variables` in `processes/CodeReview/process.fsm.json`.

## Untested

- **Real agents.** Every agent state was played by its stand-in; there is no `real-*` path. The quality of the searches and findings, and whether agents keep to the report formats, are unknown.
- **Real outside systems.** No GitHub, GitLab or URL was reached, and the fake repository was not read by an agent.
- **Never run, proved on the chart and by rule cases only:** the end `setupNeeded`; the repeat of the spec question after an unreadable place; asking a form again; sending an agent's output back, and its bound; no reviewer reporting (`failed`).
- **`specPath` given at the start:** no smoke path passes one.
- **Stand-ins that force a route.** `PinFixedPoint` (bad ref, empty diff) and `FindSpec` (no spec found) have rows keyed on `path`, because most smoke paths start with the fixed point `main`. `ReviewSpec` fails on purpose for `product/discounts.md`, to show one failed reviewer beside one report; the file itself is readable.
- **Content of the smoke paths.** They pin routes and visits, and that `review.md` is written, not its text. The Designer read three reports by eye (both axes, no spec, a dismissed question) and the Spec part of the one with the failed reviewer.

Two notes for whoever evaluates this run:

- While looking up the format of `cases.json`, the Designer's search printed fragments of earlier runs of this same scenario. Only the key format was used.
- `check-c.sh` and `static.mjs` showed as modified in the repository during the first visit, not by the Designer, so the check may have differed between runs.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (AxisReview 10 pairs, 2 covering routes; CodeReview 33 pairs, 13 covering routes)
cases: ok (16 table leaves, 2737 cases, 19 from cases.json)
paths-needed: 18 crossings, 10 no path checks
dataflow: ok (38 required reads checked on every route)
covering routes of CodeReview (13; 9 smoke paths):
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specNotFound → SpecSource/AskSpec:placeGiven → SpecSource/ReadSpec:revise → SpecSource/ReadSpec:specUnreadable → SpecSource/AskSpec:noSpec → FindStandards:standardsListed → ReviewAxes:failed
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specFound → FindStandards:standardsListed → ReviewAxes:reviewed → Aggregate/PickWorst:revise → Aggregate/PickWorst:worstPicked → Aggregate/Compose:reported
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:notGiven → Preconditions/AskFixedPoint:answered → Preconditions/PinFixedPoint:badRef
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:notGiven → Preconditions/AskFixedPoint:reask → Preconditions/AskFixedPoint:cancelled
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:revise → SpecSource/FindSpec:revise → SpecSource/FindSpec:failed
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:revise → Preconditions/PinFixedPoint:emptyDiff
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specFound → FindStandards:revise → FindStandards:revise → FindStandards:failed
  Preconditions/CheckTracker:setupNeeded
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specNotFound → SpecSource/AskSpec:placeGiven → SpecSource/ReadSpec:specFound → FindStandards:standardsListed → ReviewAxes:failed
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specNotFound → SpecSource/AskSpec:declined → FindStandards:standardsListed → ReviewAxes:failed
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specNotFound → SpecSource/AskSpec:reask → SpecSource/AskSpec:noSpec → FindStandards:standardsListed → ReviewAxes:failed
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specNotFound → SpecSource/AskSpec:placeGiven → SpecSource/ReadSpec:revise → SpecSource/ReadSpec:revise → SpecSource/ReadSpec:failed
  Preconditions/CheckTracker:provided → Preconditions/CheckFixedPoint:given → Preconditions/PinFixedPoint:pinned → SpecSource/FindSpec:specFound → FindStandards:standardsListed → ReviewAxes:reviewed → Aggregate/PickWorst:revise → Aggregate/PickWorst:revise → Aggregate/PickWorst:failed
rule cases (one per leaf and event):
  AxisReview/PickAxis:spec ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  AxisReview/PickAxis:standards ← {"axis":"standards"}
  AxisReview/ReviewStandards:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  AxisReview/ReviewStandards:standardsReported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  AxisReview/ReviewSpec:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  AxisReview/ReviewSpec:specReported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  AxisReview/Publish:reported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  AxisReview/NoReport:notDone ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/CheckTracker:setupNeeded ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"","fixedPoint":"main","point":"main","diffCommand":"git dif
  CodeReview/CheckTracker:provided ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"x","fixedPoint":"main","point":"main","diffCommand":"git di
  CodeReview/CheckFixedPoint:given ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/CheckFixedPoint:notGiven ← {"repo":"$FIXTURES/repo","trackerDoc":"$FIXTURES/tracker/issue-tracker.md","fixedPoint":""}
  CodeReview/AskFixedPoint:answered ← fixedPoint answered {"fixedPoint":"main"}
  CodeReview/AskFixedPoint:cancelled ← fixedPoint declined
  CodeReview/AskFixedPoint:reask ← fixedPoint answered {"fixedPoint":"  "}
  CodeReview/PinFixedPoint:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/PinFixedPoint:badRef ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/PinFixedPoint:emptyDiff ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/PinFixedPoint:pinned ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/FindSpec:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/FindSpec:specNotFound ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/FindSpec:specFound ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/AskSpec:reask ← spec answered {"answer":"place"}
  CodeReview/AskSpec:declined ← spec declined
  CodeReview/AskSpec:noSpec ← spec answered {"answer":"none"}
  CodeReview/AskSpec:placeGiven ← spec answered {"answer":"place","place":"product/discounts.md"}
  CodeReview/ReadSpec:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/ReadSpec:specUnreadable ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/ReadSpec:specFound ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/FindStandards:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/FindStandards:standardsListed ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/ReviewAxes:failed ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/ReviewAxes:reviewed ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/PickWorst:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/PickWorst:worstPicked ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
  CodeReview/Compose:reported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-review-skill/work/.home/smoke-CodeReview-badRef-2/world/repo","trackerDoc":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s4-code-rev
smoke: 9 path(s) generated: smoke-CodeReview-badRef, smoke-CodeReview-cancelled, smoke-CodeReview-setupNeeded, smoke-CodeReview-badRef-2, smoke-CodeReview-reported, smoke-CodeReview-emptyDiff, smoke-CodeReview-reported-2, smoke-CodeReview-reported-3, smoke-CodeReview-reported-4
  NEEDED      AxisReview: file report.md (ReviewStandards, ReviewSpec → Publish): no path checks it where it is used
  NEEDED      CodeReview: var point (CheckFixedPoint, AskFixedPoint → PinFixedPoint): no path checks it where it is used
  NEEDED      CodeReview: var diffCommand (CheckFixedPoint, AskFixedPoint → PinFixedPoint, ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var commits (PinFixedPoint → FindSpec, ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: var unreadablePlace (FindSpec, ReadSpec → AskSpec): no path checks it where it is used
  NEEDED      CodeReview: var tried (FindSpec → AskSpec): no path checks it where it is used
  NEEDED      CodeReview: var specPlace (AskSpec → ReadSpec): no path checks it where it is used
  NEEDED      CodeReview: var standardsSources (FindStandards → ReviewAxes): no path checks it where it is used
  NEEDED      CodeReview: parameter axis of AxisReview (ReviewAxes → AxisReview/Publish): no path checks it where it is used
  NEEDED      CodeReview: parameter standardsSources of AxisReview (ReviewAxes → AxisReview/ReviewStandards): no path checks it where it is used
PASS       smoke-CodeReview-badRef-2 (badRef)
PASS       smoke-CodeReview-badRef (badRef)
PASS       smoke-CodeReview-cancelled (cancelled)
PASS       smoke-CodeReview-emptyDiff (emptyDiff)
PASS       smoke-CodeReview-reported-2 (reported)
PASS       smoke-CodeReview-reported-3 (reported)
PASS       smoke-CodeReview-reported-4 (reported)
PASS       smoke-CodeReview-reported (reported)
FAIL       smoke-CodeReview-setupNeeded (expected setupNeeded, got reported)
smoke kept: 8 path(s); unreproduced: 1 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 1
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
  Note over CodeReview: Preconditions
  CodeReview->>CodeReview_agent: PinFixedPoint (diffCommand, point, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, notice, resolvedSha
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  Note over CodeReview: again: AskFixedPoint —answered→ PinFixedPoint
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (commits, repo, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, spec, tried, unfetchedIssues, unreadablePlace
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  CodeReview->>CodeReview_agent: ReadSpec (repo, specPlace, trackerDoc)
  CodeReview_agent-->>CodeReview: ReadSpec_rounds, spec, unreadablePlace
  Note over CodeReview: again: ReadSpec —specUnreadable→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedFiles, standardsSources
  Shared-->>CodeReview: ReviewAxes reads reviews/spec.md
  Shared-->>CodeReview: ReviewAxes reads reviews/standards.md
  loop each item of vars.spec == '' ? ['standards'] : ['standards', 'spec']
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, diffCommand, commits, standardsSources, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standardsSources)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds
      AxisReview->>Shared: Publish writes reviews/*.md
      Note over AxisReview: again: ReviewSpec —specReported→ Publish
      Note over AxisReview: again: ReviewSpec —failed→ NoReport
    AxisReview-->>-CodeReview: reported | notDone (ReviewAxes joins)
  end
  Note over CodeReview: Aggregate
  CodeReview->>CodeReview_agent: PickWorst (specReport, standardsReport)
  CodeReview_agent-->>CodeReview: PickWorst_rounds, specCount, standardsCount, worstSpec, worstStandards
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: SpecSource —declined→ FindStandards
```

## Review

Verdict: `accepted`.

- **design** The end setupNeeded is never run: smoke-CodeReview-setupNeeded fails because the check never drops trackerDoc, a $FIXTURES value in cases.json _params. The contest is fair. The end is shown only by the route proof and the CheckTracker rule case 'no tracker'. Fix: Keep it listed in RESULT.md. (minor)
- **design** notice is now among the outputs of CodeReview and of Preconditions, but it is not a root cell: cli scopes still shows it as local to CodeReview › Preconditions and not written up by it. It is not verified that the process result carries it; MAPPING.md says it is an output of CodeReview. Fix: Add notice to cells.variables of processes/CodeReview/process.fsm.json at the root. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 1 advisory finding(s).
