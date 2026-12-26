# RESULT: code-review as an FSM process

Two processes, all tables, no trigger or handler code: `CodeReview` (root: 7 states at level 1, 3 in `FixedPoint`) and `AxisReview` (one child per axis: `Review` with 5 states).

**Converged**: `contract.mjs diff` prints `STUBS none`, `contracts: unchanged`; `check.sh --static` prints `static: ok, 0 warning(s)`; `check.sh --mapping` prints `MAPPING.md: ok`.

## Runs

| path | kind | end |
| --- | --- | --- |
| `gen-reported`, `gen-emptyDiff`, `gen-unresolved` | generated, scripted agents | `reported`, `emptyDiff`, `unresolved` |
| `issue-spec` (spec from an issue, both axes) | hand, scripted | `reported` |
| `spec-review-failed` (no tracker, the Spec review fails) | hand, scripted | `reported`, the Spec section saying the review was not done |
| `no-spec-after-wrong-path` (asked twice, no spec) | hand, scripted | `reported`, "No spec available" |
| `no-fixed-point` (blank, then declined) | hand, scripted | `noFixedPoint` |
| `real-review` | the five agent states by the real agent (claude) | `reported` |

All pass (`logs/22-all-scripted.txt`, `logs/20-real-review.txt`). The ends `failed`, `checkFailed` and `childFailed` are proved reachable by the static check only: no path runs them.

**Not generated** by `--static --paths`: 12 lines (`logs/17-static-paths.txt`). Three causes:

- the generator starts from the first hand path's parameters (`since` and `trackerDoc` given) and never empties them: end `noFixedPoint`, loop `AskFixedPoint:reask`, branches `Tracker:missing`, `Given:notGiven`, `AskFixedPoint:named`, `AskFixedPoint:noFixedPoint`. The hand paths take all six;
- it finds no small `tried` list for `notFound`: loops `AskSpec:specGiven FindSpec:notFound`, `AskSpec:reask`, branches `FindSpec:notFound`, `AskSpec:specGiven`, `AskSpec:noSpec`. The hand paths take all but `AskSpec:reask` ("it is here" without saying where), which no path runs;
- the end `unresolved`, by the route through `AskFixedPoint`: reached by `gen-unresolved` through `Given`.

## The real agent (step 5b)

`check.sh <work> claude real-review` took about 40 s and ended on `reported` with every check passing; its report is kept in `real/report.md`.

- Models by tier: Haiku for `small`, Sonnet for `normal`, as the CLI printed for `Standards` and the reviewers.
- `spec.md` is the issue, byte for byte. The report has 7 Standards findings (5 hard violations, 2 smells marked as judgement calls) and 4 Spec findings, each quoting a line of the issue.
- No check sent an agent back: every agent state passed on its first visit, so the `revise` loops are untested by the real agent.
- Differences from the stand-ins: more findings, of the same shape.
- One scope-creep finding cites the spec line "nearest" to the unasked code, which says little. The source asks for a quoted line for each finding, scope creep included.
- One reviewer tried `git grep`, which the fake repository does not offer, and went on without it.

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| the git repository (`repo`) | `fixtures/repo` (the working tree) and `fixtures/bin/git`, a read-only script answering `rev-parse`, `diff`, `log`, `show` and a few more from `fixtures/.server/`. It is not a real repository: this session was told not to use git, so nothing ran `git init` |
| the issue tracker (`trackerDoc`) | `fixtures/docs/issue-tracker.md` and `fixtures/docs/issues/12.md` |

Narrowing: the tracker is reached only through its document. No GitHub or GitLab command was tried.

## Ambiguities

Answered by the owner (`questions-1.json`):

1. No tracker: tell the user and go on without issue references.
2. A path the user passed with nothing there: say so, go on down the list, then ask.
3. A failed reviewer: present the other axis, and say this one was not done. The owner called one retry "reasonable"; it is not built.
4. No fixed point: the review ends.

Decided here:

- "will skip and report 'no spec available'" against "skip the Spec sub-agent": no Spec child is started, and the report carries the words.
- "Verbatim or lightly cleaned": the reviewers return a list of findings, and the child writes the report from it. The count and the worst issue then cannot disagree with the text.
- When both reviews fail, the run still ends on `reported`, both sections saying so.
- A failing `Pin`, `FindSpec` or `Standards` ends the run; the source does not cover it.
- "Three attempts" for an output that fails its check is this library's bound, not the source's.
- Not checked by any rule, only asked in the prompts: under 400 words, skipping what tooling enforces, a repo standard overriding a smell, and whether `standards` holds every file (only `CODING_STANDARDS.md` and `CONTRIBUTING.md` are checked, on the agent's word that they exist).
- Known gap: when the user's own answer leads to the spec, the report no longer lists the earlier places that held nothing (they were shown in the form).

## Counts

- Levels reached: 2. Restarts: 1, at the root (level 1), from the change log of `CONTRACTS.md`.
- `check.sh` runs: 14 (9 `--static`, of which 2 with `--paths`; 1 `--mapping`; 3 scripted path runs, the first stopped by the layers; 1 real). `cli validate` was never run alone.

## Sequence

```mermaid
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  Note over CodeReview: FixedPoint
  CodeReview->>CodeReview_agent: Pin (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: Pin_rounds, changedFiles, commit, commits, diffCommand
  CodeReview->>role_user: AskFixedPoint: asks fixedPoint
  role_user-->>CodeReview: answers fixedPoint
  Note over CodeReview: again: AskFixedPoint —named→ Pin
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, repo, specAnswer, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, specNote, specSource, tried
  CodeReview->>CodeReview_agent: Standards (repo)
  CodeReview_agent-->>CodeReview: Standards_rounds, codingStandards, contributing, standards
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  loop each axis: standards, and spec when there is one
    CodeReview->>+AxisReview: Reviews spawns AxisReview (axis, repo, diffCommand, commits, standards, specSource, spec)
      Note over AxisReview: Review
      AxisReview->>AxisReview_agent: ReviewStandards (commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (commits, diffCommand, repo, spec, specSource)
      AxisReview_agent-->>AxisReview: ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reviews/*.md
      AxisReview->>Shared: Publish writes summaries/*.txt
      AxisReview->>Shared: NotDone writes reviews/*.md
      AxisReview->>Shared: NotDone writes summaries/*.txt
      Note over AxisReview: again: ReviewStandards —failed→ NotDone
      Note over AxisReview: again: ReviewSpec —reviewed→ Publish
      Note over AxisReview: again: ReviewSpec —checkFailed→ NotDone
      Note over AxisReview: again: ReviewSpec —failed→ NotDone
    AxisReview-->>-CodeReview: published | notDone (Reviews joins)
  end
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Shared-->>CodeReview: Aggregate reads summaries/spec.txt
  Shared-->>CodeReview: Aggregate reads summaries/standards.txt
  Note over CodeReview: again: Tracker —missing→ FixedPoint
  Note over CodeReview: again: AskSpec —specGiven→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ Standards
```

From `cli sequence`, the loop's label shortened. The diagram is breadth first: `AskSpec` appears after `Standards` although it runs before it.
