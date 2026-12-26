# RESULT

Two processes, tables only: `CodeReview` (the root) pins the diff, finds the spec and the standards, runs one `AxisReview` child per axis at the same time, and composes `report.md`. Not run with a real agent.

## Checks

- `check.sh --static`: `static: ok, 0 warning(s)`; 15 of 15 states reached, 11 ends witnessed, 13 table leaves over 3259 cases (30 cases of ours in `processes/cases.json`). `check.sh --mapping`: ok.
- In a scratch copy, with stand-ins: the 7 trial paths of `.scratch/paths/` pass; the smoke run from `fixtures/smoke-params.json` ends on `reported`; the 5 generated paths pass.
- 1 validate by hand, 5 static checks of this folder.

| trial path | end | shows |
| --- | --- | --- |
| `main` | `reported` | both reviews, the text of `report.md` |
| `no-spec-after-a-wrong-place` | `reported` | the same unusable answer twice, then no spec: one child, "no spec available" |
| `user-locates-spec` | `reported` | a blank fixed point and a missing place asked again, then the user's place read |
| `unconfigured`, `cancelled`, `bad-ref` | their own ends | the stops before a review |
| `repo-missing` | `failed` | an agent that cannot work |

Not generated: with the start parameters of the smoke run given, the generator cannot leave `trackerDoc` or `fixedPoint` out, so it does not make `unconfigured`, `cancelled`, or the routes through `AskFixedPoint`. This is the generator's limit; the trial paths `unconfigured`, `cancelled` and `user-locates-spec` take them.

Proved only statically, taken by no path: the `revise` loops and `checkFailed` of the five agent states, `childFailed`.

## Ends of `CodeReview`

| end | when | the user gets |
| --- | --- | --- |
| `reported` | the review is done | `report.md` |
| `unconfigured` | no `trackerDoc` | `notice`: run `/setup-matt-pocock-skills` |
| `cancelled` | the user names no fixed point | `notice` |
| `badRef`, `emptyDiff` | the fixed point does not resolve; the diff is empty | `notice` with the cause |
| `checkFailed`, `failed`, `childFailed` | an output fails its check three times; an agent cannot work; a reviewer cannot work | the engine's fact only |

## Decisions where the source leaves room

- **No owner question was asked**: none of these changes what the source says of a route.
- **No tracker** stops the run even if the commits name no issue: the source asks for it before step 1.
- **A bad ref and an empty diff** are two ends, not a second question: "should fail here". The next act differs (another ref; nothing to do).
- **Who reports "no spec available"**: step 2 has the Spec sub-agent say it, step 4 skips that sub-agent. The later, more specific sentence is followed: no Spec child is started and `report.md` carries the note.
- **The user declining to say where the spec is** counts as "there isn't one". Declining to name a fixed point ends on `cancelled`, an end the source does not name.
- **A place the user names that gives no spec** leads to the question again, without a limit.
- **Several issues referenced**: all are fetched, one after the other in `spec.md`.
- **One review lost** ends the run without a report: the source gives no report with one axis only, except for a missing spec.
- **Three attempts** for each agent output that fails its check: the source gives no number.
- **Roles**: `coordinator` is assumed, for the agent that follows the skill.
- **Parameters added**: `repo` (agents work in an empty folder) and `trackerDoc` (the "tracker doc" of step 2).

## Departures

- **Reports as lists.** Each reviewer returns its findings as a list, and a table writes them out unchanged and in the reviewer's order, so the counts and the checks rest on the findings themselves. A reviewer's free prose around the findings has no place in `report.md`.
- **One child process for both axes**: a table spawns one process only, so `AxisReview` picks its reviewer by `axis`. Each child is given its own axis's material only.
- **Judged by the prompts alone, no table can check them**: a repository standard overriding a smell, skipping what tooling enforces, a hunk quoted truly from the diff, a spec file really matching the feature, 400 words, a standards file missed under another name.
- `HEAD` is not frozen: both reviewers run the source's own command, so a commit made during the run would reach them.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the git repository | `repo` | `fixtures/setup.sh` builds `repo/`: `main`, then `fetch-retries` with three commits, one closing #45 |
| the tracker and its doc (not in the source) | `trackerDoc` | `fixtures/docs/issue-tracker.md`, `fixtures/tracker/45.md`: issues as Markdown files, no CLI |
| the spec's path | `specPath` | none; a stand-in row and a case cover it |

## Next step: the real agent (5b)

Not done here. The path would be `paths/real-main.json`: the parameters of `fixtures/smoke-params.json`, expected end `reported`, two children, and `report.md` holding both headings. The fake has a thrown string and a missing JSDoc comment (Standards), five attempts instead of four, no log, and a cache nobody asked for (Spec). It takes no loop unless a check sends an agent back.

## Sequence

```mermaid
%% CodeReview
sequenceDiagram
  participant CodeReview as CodeReview
  participant CodeReview_agent as CodeReview agent
  actor role_user as user
  participant AxisReview as AxisReview
  participant AxisReview_agent as AxisReview agent
  participant Shared as Run's shared data
  CodeReview->>CodeReview_agent: PinDiff (pin, repo)
  CodeReview_agent-->>CodeReview: PinDiff_rounds, changedFiles, commits, diffCommand, gitError, log, notice, sha
  CodeReview->>role_user: AskFixedPoint: asks fixedPoint
  role_user-->>CodeReview: answers fixedPoint
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, pin, repo, specAnswer, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, hasSpec, spec, tried
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, named, standards
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  loop each item of ["standards", "spec"]
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repo, diffCommand, commits, standards, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: ReviewStandards_rounds, axisReport, axisSummary, standardsFindings, standardsWorst
      AxisReview->>AxisReview_agent: ReviewSpec (commits, diffCommand, repo, spec)
      AxisReview_agent-->>AxisReview: ReviewSpec_rounds, axisReport, axisSummary, specFindings, specWorst
      AxisReview->>Shared: Publish writes reviews/*.md
      AxisReview->>Shared: Publish writes summaries/*.txt
      Note over AxisReview: again: ReviewSpec —reviewed→ Publish
    AxisReview-->>-CodeReview: checkFailed | failed | published (ReviewAxes joins)
  end
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Shared-->>CodeReview: Aggregate reads summaries/spec.txt
  Shared-->>CodeReview: Aggregate reads summaries/standards.txt
  Note over CodeReview: again: AskFixedPoint —given→ PinDiff
  Note over CodeReview: again: AskSpec —located→ FindSpec
  Note over CodeReview: again: AskSpec —noSpec→ FindStandards
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (2 processes, 15/15 states reached, 11 ends witnessed; 13 table leaves, 3259 cases; 18 reads checked)
  time: validate 40 ms, reach 3 ms, triggers 150 ms, dataflow 7 ms; total 232 ms (engine load 32 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 7 of 7
PASS       bad-ref (badRef)
PASS       cancelled (cancelled)
PASS       main (reported)
PASS       no-spec-after-a-wrong-place (reported)
PASS       repo-missing (failed)
PASS       unconfigured (unconfigured)
PASS       user-locates-spec (reported)

## generated paths (check.sh --static --paths)
time: validate 37 ms, reach 4 ms, triggers 376 ms, dataflow 13 ms, paths 7967 ms; total 8438 ms (engine load 41 ms)
paths: 5 generated for CodeReview (5 pass, 0 fail), 8 not generated; ends 3/5, decision branches 10/14; rows merged into 2 standins.json
  PASS paths/gen-emptyDiff.json  end emptyDiff (emptyDiff, 3 steps, 0 answers)
  PASS paths/gen-reported-1.json  end reported (reported, 7 steps, 0 answers)
  PASS paths/gen-reported-2.json  loop AskSpec:located FindSpec:notFound (reported, 9 steps, 1 answers)
  PASS paths/gen-reported-3.json  loop AskSpec:reask (reported, 9 steps, 2 answers)
  PASS paths/gen-badRef.json  branch PinDiff:badRef (badRef, 3 steps, 0 answers)
  not generated end unconfigured (CodeReview/CheckTracker: the simulated data takes configured, not unconfigured (the route's earlier inputs decide it))
  not generated end badRef (CodeReview/CheckFixedPoint: the simulated data takes given, not missing (the route's earlier inputs decide it))
  not generated end cancelled (CodeReview/CheckFixedPoint: the simulated data takes given, not missing (the route's earlier inputs decide it))
  not generated loop AskFixedPoint:reask (CodeReview/CheckFixedPoint: the simulated data takes given, not missing (the route's earlier inputs decide it))
  not generated branch CheckTracker:unconfigured (CodeReview/CheckTracker: the simulated data takes configured, not unconfigured (the route's earlier inputs decide it))
  not generated branch CheckFixedPoint:missing (CodeReview/CheckFixedPoint: the simulated data takes given, not missing (the route's earlier inputs decide it))
  not generated branch AskFixedPoint:given (CodeReview/CheckFixedPoint: the simulated data takes given, not missing (the route's earlier inputs decide it))
  not generated branch AskFixedPoint:cancelled (CodeReview/CheckFixedPoint: the simulated data takes given, not missing (the route's earlier inputs decide it))
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
