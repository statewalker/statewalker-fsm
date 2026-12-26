# RESULT: code review along two axes

The source, an agent skill, became two processes. Every leaf is an events table: there is no trigger or handler code. The Reviewer accepted the library with one minor finding left open (see Findings left).

The Designer ran the check seven times (four in the first visit, three after the Reviewer's send-back); each run includes one `validate --strict`.

## Processes

**`CodeReview`** reviews the diff between `HEAD` and a fixed point along the axes Standards and Spec, and reports them side by side in `review.md`. It spawns `AxisReview`.

| State | What it does |
| --- | --- |
| `CheckTracker` | decides whether an issue tracker was provided |
| `CheckFixedPoint`, `AskFixedPoint` | decide whether a fixed point was given; ask the user for it when not |
| `PinFixedPoint` (agent) | confirms that the ref resolves and the diff is not empty; notes the commits and the diff command |
| `FindSpec` (agent), `AskSpec` | look for the spec in the source's order; ask the user when nothing is found |
| `FindStandards` (agent) | lists the files that document how code should be written |
| `ReviewBothAxes` | starts one `AxisReview` per axis at once and joins them; no Spec child when there is no spec |
| `NameWorstIssues` (agent) | names the worst issue within each axis |
| `Aggregate` | composes `review.md`: both reports verbatim, then the one-line summary |

Ends: `reported`, `trackerMissing`, `badRef`, `emptyDiff`, `cancelled`, and for a failure of the run `failed`, `checkFailed`, `childFailed`.

**`AxisReview`** reviews the diff along one axis and hands the report back through the run's shared data (`reviews/<axis>.md`). It spawns nothing. States: `ChooseAxis`, `ReviewStandards` (agent), `ReviewSpec` (agent), `PublishReport`, `NoReport`. Ends: `published`, `unreported`.

## Owner answers

All four are the owner's own assumptions or practice, not the source's text.

| Question | Answer that held | Honoured by |
| --- | --- | --- |
| q1: no issue tracker | stop before any review work, and tell the user to run `/setup-matt-pocock-skills` and start again | `CheckTracker`, end `trackerMissing`, its `message` |
| q2: nothing readable where the user said the spec is | say what was not found and ask again, without a limit | loop `FindSpec` `nothingFound` → `AskSpec` `specNamed` → `FindSpec`; `specNote` in the form's message |
| q3: the user closes the spec question | cancel the run; only an explicit "there isn't one" skips the Spec review | `AskSpec`: a decline is `cancelled`, the answer `none` is `noSpec` |
| q4: one reviewer fails | still report, the failed axis plainly named under its heading and in the summary line; both fail: the run fails without a report | `AxisReview/NoReport`; `ReviewBothAxes` `reviewed` (sets `standardsStatus`, `specStatus`) and `childFailed`; the text of `Aggregate` |

## Ambiguities and decisions

- **No spec, said two ways** ("the Spec sub-agent will skip and report" against "skip the Spec sub-agent and note this"): the second, more specific. The reviewer is not started; `Aggregate` writes "no spec available".
- **"work-in-progress changes" against `git diff <fixed-point>...HEAD`**: the exact command. Only committed changes are reviewed, and the message of `emptyDiff` says so.
- **Issue references come before the user's path**: kept, since the source says "in this order".
- **An issue that cannot be fetched**: that source found nothing, and the search goes on.
- **Several issues, or several matching files**: the fetched issues together are the spec; of the files, the agent takes the best match.
- **A bad fixed point typed in the form**: ends `badRef`, as one given at the start; it is not asked again.
- **"verbatim or lightly cleaned"**: verbatim.
- **"Under 400 words"**: a soft rule in both reviewers' prompts; no route depends on it.
- **Issue references and `--oneline`**: `--oneline` shows subjects only, so `FindSpec` also reads the full commit messages.
- **Speculative Generality refers to the spec, which the Standards reviewer is not given**: its inputs stay as the source lists them; it judges from the diff and the commits.
- **Standards fails while Spec was skipped**: q4 does not cover it. The run fails (`childFailed`), since no axis was reviewed.
- **An agent whose output fails its check**: sent back, and given up on the third failure. The source sets no bound.
- **The role name `coordinator`** is assumed; the source says "this skill".

## Outside resources

| Resource | Parameter | Fake |
| --- | --- | --- |
| git repository, read only | `repo` | `fixtures/shop`, built by `fixtures/setup.sh`: a feature branch with a commit citing issue #12, one matching `docs/csv-export.md`, and one with neither |
| issue tracker, read only, through its document | `tracker` (a path or the text) | `fixtures/tracker/TRACKER.md` and `fixtures/tracker/issues/12.md`; the smoke paths give the document as text instead |

The process writes nothing outside the run.

## Departures

- **Git commands are agent work.** A table cannot run git, so `PinFixedPoint` is a small agent whose returned evidence is checked. It still comes before the spec search and the reviewers.
- **Aggregation is two states.** `NameWorstIssues` judges and `Aggregate` composes, so no agent can merge, reorder or shorten the reports.
- **Findings have a fixed one-line shape** (`- [hard] …`, `- [missing] …`; "None." for an empty section). The source does not ask for it; it lets the table count and check findings.
- **One child process serves both axes**, chosen by its parameter `axis`.

## Findings left

- **Open, minor (Reviewer):** in `ReviewBothAxes`, `reviewed` and `childFailed` count every child status but `pending` as over. A `blocked` child (an interrupted job waiting for a person's decision) beside a published one would be reported as a failed axis. The Reviewer read this in the engine's source and did not reproduce it. Suggested fix: test `c.status in ["done", "failed", "cancelled"]` in both events. It is not applied, because the library is reported as it was judged.
- Contested: none. The three smoke paths contested in the first round were fixed in the second.

## Untested

- **The real agents.** No path ran with a real agent (the skill's step 5b); all runs used scripted stand-ins, so the prompts are unproven.
- **Real outside systems.** No stand-in runs git or fetches an issue; the fakes were not read by an agent.
- **Ends and branches no path runs:** `emptyDiff`, `noSpec`, a failed reviewer (q4), `failed`, `childFailed`, `checkFailed`. The route and rule checks cover them, with hand cases for `emptyDiff` and q4.
- **What `review.md` says for a skipped or a failed axis.** The expressions type-check, but no run showed their text.
- **The spec found without asking.** The full smoke run gets its spec from the user's answer; a spec from an issue, from the path given at the start or from a matching file has rule checks and stand-in rows, but no run.
- **Rules only the prompts ask for:** the 400 words, quotes that match the spec or the hunk, smells suppressed by a repository standard, findings a tool already enforces, and a `CODING_STANDARDS.md` or `CONTRIBUTING.md` the agent did not notice.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (AxisReview 13 pairs, 4 covering routes; CodeReview 33 pairs, 15 covering routes)
cases: ok (15 table leaves, 9892 cases, 16 from cases.json)
paths-needed: 18 crossings, 18 no path checks
dataflow: ok (39 required reads checked on every route)
covering routes of CodeReview (15; 6 smoke paths):
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:specFound → FindStandards:standardsListed → ReviewBothAxes:reviewed → NameWorstIssues:revise → NameWorstIssues:worstNamed → Aggregate:reported
  CheckTracker:trackerProvided → CheckFixedPoint:notSpecified → AskFixedPoint:supplied → PinFixedPoint:badRef
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:nothingFound → AskSpec:specNamed → FindSpec:failed
  CheckTracker:trackerProvided → CheckFixedPoint:notSpecified → AskFixedPoint:reask → AskFixedPoint:cancelled
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:revise → PinFixedPoint:emptyDiff
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:specFound → FindStandards:revise → FindStandards:failed
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:nothingFound → AskSpec:reask → AskSpec:cancelled
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:revise → FindSpec:revise → FindSpec:checkFailed
  CheckTracker:trackerMissing
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:specFound → FindStandards:standardsListed → ReviewBothAxes:childFailed
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:nothingFound → AskSpec:noSpec → FindStandards:failed
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:revise → PinFixedPoint:revise → PinFixedPoint:checkFailed
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:specFound → FindStandards:standardsListed → ReviewBothAxes:reviewed → NameWorstIssues:failed
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:specFound → FindStandards:revise → FindStandards:revise → FindStandards:checkFailed
  CheckTracker:trackerProvided → CheckFixedPoint:specified → PinFixedPoint:pinned → FindSpec:specFound → FindStandards:standardsListed → ReviewBothAxes:reviewed → NameWorstIssues:revise → NameWorstIssues:revise → NameWorstIssues:checkFailed
rule cases (one per leaf and event):
  AxisReview/ChooseAxis:standards ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  AxisReview/ChooseAxis:spec ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  AxisReview/ReviewStandards:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  AxisReview/ReviewStandards:standardsReported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  AxisReview/ReviewSpec:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  AxisReview/ReviewSpec:specReported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  AxisReview/PublishReport:published ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  AxisReview/NoReport:unreported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/CheckTracker:trackerProvided ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/CheckTracker:trackerMissing ← {"repo":"$FIXTURES/shop","tracker":"","fixedPoint":"before-rename"}
  CodeReview/CheckFixedPoint:specified ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/CheckFixedPoint:notSpecified ← {"repo":"$FIXTURES/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is tracker/issues/12.md. To fetch an issue, read its file; one without a file does not exist.","fixedPoint":
  CodeReview/AskFixedPoint:supplied ← fixedPoint answered {"fixedPoint":"x"}
  CodeReview/AskFixedPoint:cancelled ← fixedPoint declined
  CodeReview/AskFixedPoint:reask ← fixedPoint answered {"fixedPoint":"  "}
  CodeReview/PinFixedPoint:revise ← {"repo":"","tracker":"The issues are Markdown files, one per issue: issue #12 is tracker/issues/12.md. To fetch an issue, read its file; one without a file does not exist.","fixedPoint":"","event":"pi
  CodeReview/PinFixedPoint:badRef ← {"repo":"","tracker":"The issues are Markdown files, one per issue: issue #12 is tracker/issues/12.md. To fetch an issue, read its file; one without a file does not exist.","fixedPoint":"","event":"ba
  CodeReview/PinFixedPoint:emptyDiff ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/PinFixedPoint:pinned ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/FindSpec:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/FindSpec:nothingFound ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/FindSpec:specFound ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/AskSpec:reask ← spec answered {"answer":"named","where":""}
  CodeReview/AskSpec:cancelled ← spec declined
  CodeReview/AskSpec:noSpec ← spec answered {"answer":"none","where":""}
  CodeReview/AskSpec:specNamed ← spec answered {"answer":"named","where":"x"}
  CodeReview/FindStandards:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/FindStandards:standardsListed ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/ReviewBothAxes:reviewed ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/ReviewBothAxes:childFailed ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/NameWorstIssues:revise ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/NameWorstIssues:worstNamed ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
  CodeReview/Aggregate:reported ← {"repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s4-code-review-skill/work/.home/smoke-CodeReview-badRef/world/shop","tracker":"The issues are Markdown files, one per issue: issue #12 is track
smoke: 6 path(s) generated: smoke-CodeReview-badRef, smoke-CodeReview-cancelled, smoke-CodeReview-cancelled-2, smoke-CodeReview-trackerMissing, smoke-CodeReview-cancelled-3, smoke-CodeReview-reported
  NEEDED      AxisReview: file report.md (ReviewStandards, ReviewSpec → PublishReport): no path checks it where it is used
  NEEDED      CodeReview: var fixedPoint (AskFixedPoint → PinFixedPoint): no path checks it where it is used
  NEEDED      CodeReview: var diffCommand (PinFixedPoint → ReviewBothAxes): no path checks it where it is used
  NEEDED      CodeReview: var commits (PinFixedPoint → FindSpec, ReviewBothAxes): no path checks it where it is used
  NEEDED      CodeReview: var specNote (FindSpec → AskSpec): no path checks it where it is used
  NEEDED      CodeReview: var specSource (FindSpec, AskSpec → ReviewBothAxes): no path checks it where it is used
  NEEDED      CodeReview: var spec (FindSpec, AskSpec → ReviewBothAxes): no path checks it where it is used
  NEEDED      CodeReview: var namedSpec (AskSpec → FindSpec): no path checks it where it is used
  NEEDED      CodeReview: var standardsFiles (FindStandards → ReviewBothAxes): no path checks it where it is used
  NEEDED      CodeReview: var standardsStatus (ReviewBothAxes → NameWorstIssues, Aggregate): no path checks it where it is used
  NEEDED      CodeReview: var specStatus (ReviewBothAxes → NameWorstIssues, Aggregate): no path checks it where it is used
  NEEDED      CodeReview: var standardsReport (ReviewBothAxes → NameWorstIssues, Aggregate): no path checks it where it is used
PASS       smoke-CodeReview-badRef (badRef)
PASS       smoke-CodeReview-cancelled-2 (cancelled)
PASS       smoke-CodeReview-cancelled-3 (cancelled)
PASS       smoke-CodeReview-cancelled (cancelled)
PASS       smoke-CodeReview-reported (reported)
PASS       smoke-CodeReview-trackerMissing (trackerMissing)
mapping: ok
hard: 0
advisory: 0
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
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, diffCommand, message, resolved
  CodeReview->>Person: AskFixedPoint: asks fixedPoint
  Person-->>CodeReview: answers fixedPoint
  CodeReview->>CodeReview_agent: FindSpec (commits, fixedPoint, namedSpec, repo, specPath, tracker)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, spec, specNote, specSource, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, mandatory, standardsFiles
  CodeReview->>Person: AskSpec: asks spec
  Person-->>CodeReview: answers spec
  Shared-->>CodeReview: ReviewBothAxes reads reviews/spec.md
  Shared-->>CodeReview: ReviewBothAxes reads reviews/standards.md
  loop each item of constants.axes
    CodeReview->>+AxisReview: ReviewBothAxes spawns AxisReview (axis, repo, diffCommand, commits, standardsFiles, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standardsFiles)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds
      AxisReview->>Shared: PublishReport writes reviews/*.md
      Note over AxisReview: again: ReviewStandards —failed→ NoReport
      Note over AxisReview: again: ReviewSpec —specReported→ PublishReport
      Note over AxisReview: again: ReviewSpec —checkFailed→ NoReport
      Note over AxisReview: again: ReviewSpec —failed→ NoReport
      Note over AxisReview: again: PublishReport —failed→ NoReport
    AxisReview-->>-CodeReview: published | unreported (ReviewBothAxes joins)
  end
  CodeReview->>CodeReview_agent: NameWorstIssues (specCount, specReport, specStatus, standardsCount, standardsReport, standardsStatus)
  CodeReview_agent-->>CodeReview: NameWorstIssues_rounds, specWorst, standardsWorst
  Note over CodeReview: again: AskFixedPoint —supplied→ PinFixedPoint
  Note over CodeReview: again: AskSpec —specNamed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
```

## Review

Verdict: `accepted`.

- **design** CodeReview/ReviewBothAxes: `reviewed` and `childFailed` count any child status other than `pending` as over. The engine's job view also has `blocked` (an interrupted job waiting for a person's decision), so a blocked AxisReview child beside a published one would be reported as a failed axis. Read in the engine source (core/jobs.ts), not reproduced; it needs an interrupted child job. The `reviewed` condition is the one I suggested last round. Fix: Name the finished statuses in both events: `c.status in ["done", "failed", "cancelled"]` instead of `c.status != "pending"`. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
