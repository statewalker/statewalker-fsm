# RESULT: code-review skill → `CodeReview` with `AxisReview`

The library validates strictly, builds, and every end is proved. The smoke run and the real-agent run both end on `reported`. One generated path, `walk-unconfigured`, fails and is contested below.

## Check summary

From `logs/check/summary.txt` (last full check, `logs/10-check.txt`):

```text
routes: ok (AxisReview 11 pairs, 6 covering routes; CodeReview 28 pairs, 12 covering routes)
cases: ok (12 table leaves, 9678 cases, 12 from cases.json)
dataflow: ok
proof: AxisReview 3/3 ends; CodeReview 9/9 ends
PASS  gen-badRef, gen-emptyDiff, gen-incomplete-1 to -4, gen-reported, smoke (reported),
      user-asked (reported), user-unconfigured (unconfigured), walk-cancelled (cancelled)
FAIL  walk-unconfigured (expected unconfigured, got reported): contested
```

Validate runs: 2 on their own (step 2's included). Runs of `check.sh`: 9 (1 mapping lint, 5 full, 1 dry run of the real path, 2 real).

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `reported` | smoke, `gen-reported`, `user-asked` (no spec), `real-shop` (real agent) |
| `unconfigured` | `user-unconfigured`: `setup-needed.md` names the setup |
| `cancelled` | `walk-cancelled` |
| `badRef`, `emptyDiff` | `gen-badRef`, `gen-emptyDiff` (stand-ins; no real agent met them) |
| `incomplete` | `gen-incomplete-1` to `-4` |
| `checkFailed`, `failed`, `childFailed` (root) | `proof.md` only: sent by the engine, and their single transitions are on covering routes |
| `published`, `checkFailed` (child) | smoke, `gen-incomplete-*` |
| `failed` (child) | `proof.md` only, as above |
| fixed point asked again (`reask`) | `user-asked` |
| spec: search, ask, search again, ask again | `user-asked`, `gen-incomplete-2`, `gen-incomplete-3` |
| check's send-back (`revise`) | smoke: `FindStandards` and `ReviewStandards` once each; the other agent states by `proof.md` and their cases |

## Real agent

`paths/real-shop.json`: the main chain against the fake repository `shop` and its fake tracker. The scripted dry run passed; the real run passed at the first attempt, ending on `reported` in under a minute, and passed again after the last chart fix (a stricter `specFound` rule). The findings below are the first run's; the second again counted 10 and 3 with the same worst issues. The dry run was not repeated after that fix; the smoke path takes the same route and passes (`logs/check/summary-claude-real-shop.txt`):

```text
PASS       real-shop (reported)
  agent    ReviewStandards.1, ReviewSpec.1, FindSpec.1, FindStandards.1, PinFixedPoint.1: claude
```

- `PinFixedPoint` resolved `main`, and found two files and one commit. `FindSpec` read issue #12 through `gh`, its only call to the tracker. `FindStandards` listed all three standards files and left out the tracker document.
- `review.md` has both headings, the two reports and one summary line. Standards has 10 findings: breaches cite file and rule, the one smell is marked a judgement call. Spec has 3, each quoting its spec line: the fee charged per item, no check for digital items, and discount codes nobody asked for.
- Contexts stayed apart: in the two job files, "Where this state sits" shows each reviewer its own sources only.
- Different from the stand-ins: no send-back was needed, so the real agent never took an agent loop. It never met a form, a bad ref or an empty diff either.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | the run stops on `unconfigured`, with the message in `setup-needed.md` | the setup is done outside the run |
| a bad ref or an empty diff "should fail here" | two ends, `badRef` and `emptyDiff`, not a new question | "fail"; the user's next act differs |
| the Spec sub-agent "will skip and report" against "skip the Spec sub-agent and note this" | no Spec child; the report says "No spec available" | the later, more specific sentence; both readers' needs are met |
| nothing about an answer leading to no spec | `FindSpec` looks only where the user said, and the user is asked again, without a limit | the user can always answer "none" |
| nothing about declining a question | fixed point: `cancelled` (new end); spec: go on without one | the review needs a fixed point, not a spec |
| nothing about a review that cannot be finished | no partial report: `incomplete` (with `missing`), or `childFailed` | the source promises both axes side by side |
| nothing about retries | three calls per agent state, then `checkFailed` | the skill asks for a bound; three is its example's |
| the roles | the source's one agent is the `coordinator` (assumed name) | the two reviewers are named by the source |

No question was put to the owner: no open point changed a route without a hint in the source.

## Outside resources and fakes

| resource | parameter | fake |
| --- | --- | --- |
| the repository | `repo` | `fixtures/setup.sh`: `repos/shop`, `repos/notes` |
| the tracker's document and the tracker | `trackerDoc` | `docs/agents/issue-tracker.md` in each repository; `fixtures/bin/gh`, which only reads |
| a spec path | `specPath` | none; no run passes one (a stand-in row covers it) |

`repos/notes` was only used with stand-ins.

## Departures

None that changes a route. The 400-word limit, the repo overriding a smell and "skip anything tooling enforces" are asked by the prompts and not checked. "In the foreground" is the source's runtime.

## Contested

- **`walk-unconfigured` FAIL.** The end needs `trackerDoc` to be absent; the generator fills an absent value with a placeholder text, so the run rightly goes on. The file is written again on every check, even when taken over. `user-unconfigured` runs the same end and passes.
- **`READ BEFORE WRITE` (5 warnings)** on `commits`, `specRef`, `specText`. The outputs are optional because other exits do not write them, but the rule leading to each reader needs them: `pinned` tests `size(outputs.commits) > 0`, `specFound` tests `specRef` and `specText`, `noSpec` sets both. The warning on `specText` was right at first: the rule let a spec found as a file pass without it, which would have broken the spawn. The rule now requires it, with a case in `cases.json`; the checker prints the warning still, since it does not read the rule.
- **`AMBIGUOUS` smoke / gen-reported.** They take the same route on purpose, both generated.

## Sequence

The diagram is in `logs/check/sequence.md`:

```mermaid
sequenceDiagram
  participant CodeReview as CodeReview
  actor role_user as user
  participant CodeReview_agent as CodeReview agent
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>role_user: AskFixedPoint: asks point
  role_user-->>CodeReview: answers point
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, diffCommand, problem, resolved
  CodeReview->>CodeReview_agent: FindSpec (commits, fixedPoint, repo, specHint, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, specRef, specText, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, standards, wellKnown
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  loop each item of ["standards", "spec"].filter(a, a == "standards" || vars.specRef != "")
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, diffCommand, commits, sources, sourceText)
      AxisReview->>AxisReview_agent: ReviewStandards (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (report.md)
      AxisReview_agent-->>AxisReview: report.md, ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: Publish writes reports/*.md
      AxisReview->>Shared: Publish writes summaries/*.md
      Note over AxisReview: again: ReviewSpec —reviewWritten→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | published (ReviewAxes joins)
  end
  Shared-->>CodeReview: Aggregate reads reports/spec.md
  Shared-->>CodeReview: Aggregate reads reports/standards.md
  Shared-->>CodeReview: Aggregate reads summaries/spec.md
  Shared-->>CodeReview: Aggregate reads summaries/standards.md
  Note over CodeReview: again: AskFixedPoint —pointNamed→ PinFixedPoint
  Note over CodeReview: again: AskSpec —specNamed→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
```
