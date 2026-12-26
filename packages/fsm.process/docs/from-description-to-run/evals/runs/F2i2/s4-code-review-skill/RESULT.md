# RESULT: code-review

Converged: `$K diff` prints `STUBS none`, `contracts: unchanged`; `check.sh --static` prints `static: ok`; 20 of 20 scripted paths pass; the real agent run ended on `reported`.

## Library

- `CodeReview` (root): `CheckTracker`, `PinFixedPoint` (`ChooseFixedPoint`, `AskFixedPoint`, `ConfirmDiff`), `SearchSpec`, `DecideAsk`, `AskSpec` (the group `FindSpec`), `FindStandards`, `RunReviews`, `Aggregate`.
- `AxisReview` (child, one per axis, at the same time): `Review` (`ChooseAxis`, `ReviewStandards`, `ReviewSpec`, `PublishReport`, `RecordFailure`).
- Every leaf is a CEL table. Five agent states: `ConfirmDiff` small/low, the others normal/medium.

## Levels and restarts

- Levels reached: 2 in each process.
- Restarts: **0** (the change log is empty). The owner's answers changed three rough contracts before the first freeze (`CheckTracker`, `RunReviews`, `AxisReview`), so they are not restarts.
- `FindSpec` was refined as a composite and refused by D5 (3 shared cells, 7 crossing); its states moved into the root as a group, its contract unchanged.

## Checks

| | |
| --- | --- |
| `check.sh --static`, last | `static: ok`, 3 warnings, 19/19 states, 9 ends witnessed |
| `check.sh --static --paths` | 7 generated, 7 pass; ends 4/4 |
| `check.sh <work>` | 20 PASS (13 hand, 7 generated), 5 advisory `AMBIGUOUS`, below |
| `check.sh <work> claude real-shop` | PASS (`reported`) |
| `check.sh --mapping` | `MAPPING.md: ok` |
| attempts | 13 static, 4 path runs (one of them the real agent), plus the sub-agent's 1 static and 2 validate |

Ends reached: `reported`, `badRef`, `emptyDiff`, `cancelled` (generated and hand paths), `failed`, `checkFailed` (hand paths). `childFailed` is reached by no run.

**Warnings left** (`READ BEFORE WRITE`): `commits` and `report.md` are optional outputs because other exits skip them (`badRef`, `emptyDiff`; a reviewer that wrote nothing). The rule on the only route to each reader (`captured`, `reviewed`) requires them, so they are there when read.

**Not generated**: loop `AskSpec:reask` (cannot occur: an empty answer means "no spec"), branches `CheckTracker:unconfigured` and `DecideAsk:noSpec` (the generator does not combine the needed parameters and answers). Path `asked-twice` takes both branches.

**AMBIGUOUS**: `gen-badRef-1`, `gen-reported-1`, `gen-reported-2`, `gen-reported-3` against other paths, and `spec-declined` against `gen-reported-3` (the same route). All involve a `gen-*` path: advisory.

**`gen-reported-*` prove less than their name says**: the generator writes the placeholder `# Draft` as `report.md`, which the reviewers' heading rule refuses, so those runs end on `reported` with every review marked as failed. Successful reviews are shown by `both-axes`, `user-points-to-spec`, `argument-spec` and the real run.

**Untested**: `childFailed` (both reviewers' failures are caught in the child; only a crash of the child itself gives it); `SearchSpec` and `FindStandards` failing or being sent back; `ReviewStandards:failed` (it shares its route with `ReviewSpec:failed`); that the real agent obeys "the repo overrides", "skip what tooling enforces" and "under 400 words"; `specText` as handed to the reviewer (`NEEDED`): the real run's report quotes it.

## Real agent (step 5b)

- Dry run (`check.sh <work> scripted real-shop`): failed only on `spec.md`'s text, which only the real agent copies from the fake.
- `real-shop`: PASS, `reported`, about 35 s, every agent state once, no loop taken. `spec.md` came from issue #12 through the tracker document; `standards` lists `CODING_STANDARDS.md`.
- Read against the outcomes: the Standards review found the default export, the missing JSDoc and the bare `Error` as hard violations and one possible Mysterious Name as a judgement call. The Spec review found the missing tax and the CSV export as scope creep. The two axes are not mixed, and the summary gives one worst issue per axis.
- After this run, only the wording of the two decline rules (`AskFixedPoint`, `AskSpec`) changed, and paths and stand-in rows were added. The real route passes neither rule; the run was not repeated.
- Limits: one repository, one route. The user forms and the send-backs were not run with the real agent.

## Owner's answers (`questions.json`)

| question | decision |
| --- | --- |
| no tracker given (answered as an assumption) | tell the user (`notice`), go on without fetching issues |
| no fixed point when asked | end `cancelled` |
| the user's spec cannot be read | ask once more, then "no spec available (… could not be read)" |
| the user declines the spec question (assumption) | same as no spec |
| one reviewer fails (assumption) | present the other; the failed heading and summary say so |
| bad ref, empty diff | ends `badRef`, `emptyDiff`, with `message` |

## My assumptions

- Both reviews failing still ends on `reported`: each heading says it failed. The owner was asked about one failing only.
- An empty answer to "Where is the spec?" means there is none.
- "One-line summary" gives the number of findings and the worst issue per axis, on one line.
- "Three attempts" per agent state is the skill's bound, not the source's.
- A quoted spec line must occur in the spec's text (compared loosely); for scope creep, the line the behaviour goes beyond.
- The role `coordinator` is assumed for the skill's main agent.
- The diff command carries `git -C '<repo>'`, since an agent works in an empty folder. A repository path or ref holding a single quote would break it.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| git repository | `repo` (absolute path, required) | `fixtures/setup.sh` builds `repos/shop`, a branch of two commits |
| issue tracker | `tracker` (path of its document) | `docs/issue-tracker.md` in that repository; issues are files. A remote tracker with a CLI was not tried |

## Sequence

```mermaid
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  Note over CodeReview: PinFixedPoint
  CodeReview->>CodeReview_agent: ConfirmDiff (baseRef, repo)
  CodeReview_agent-->>CodeReview: ConfirmDiff_rounds, commits, diffCommand, filesChanged, gitError, message, resolvedCommit
  CodeReview->>role_user: AskFixedPoint: asks fixedPoint
  role_user-->>CodeReview: answers fixedPoint
  Note over CodeReview: again: AskFixedPoint —named→ ConfirmDiff
  CodeReview->>CodeReview_agent: SearchSpec (spec.md, commits, repo, specAnswer, specPath, tracker)
  CodeReview_agent-->>CodeReview: spec.md, SearchSpec_rounds, searchNote, specNote, specSource, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedFiles, standards
  loop each item of vars.specSource != "" ? ["standards", "spec"] : ["standards"]
    CodeReview->>+AxisReview: RunReviews spawns AxisReview (axis, repo, diffCommand, commits, standards, specSource, specText)
      Note over AxisReview: Review
      AxisReview->>AxisReview_agent: ReviewStandards (report.md, commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, standardsFindings, standardsWorst, summaryLine
      AxisReview->>AxisReview_agent: ReviewSpec (report.md, commits, diffCommand, repo, specSource, specText)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, specFindings, specWorst, summaryLine
      AxisReview->>Shared: PublishReport writes reviews/*.md
      AxisReview->>Shared: PublishReport writes summaries/*.md
      AxisReview->>Shared: RecordFailure writes reviews/*.md
      AxisReview->>Shared: RecordFailure writes summaries/*.md
      Note over AxisReview: again: ReviewStandards —failed→ RecordFailure
      Note over AxisReview: again: ReviewSpec —reviewed→ PublishReport
      Note over AxisReview: again: ReviewSpec —checkFailed→ RecordFailure
      Note over AxisReview: again: ReviewSpec —failed→ RecordFailure
    AxisReview-->>-CodeReview: published | notDone (RunReviews joins)
  end
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Shared-->>CodeReview: Aggregate reads summaries/spec.md
  Shared-->>CodeReview: Aggregate reads summaries/standards.md
  Note over CodeReview: again: CheckTracker —unconfigured→ PinFixedPoint
  Note over CodeReview: again: DecideAsk —noSpec→ FindStandards
  Note over CodeReview: again: AskSpec —pointed→ SearchSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
```

The diagram draws `AskSpec` after the reviews: `cli sequence` orders by breadth from the start. In the run it comes before `FindStandards`.
