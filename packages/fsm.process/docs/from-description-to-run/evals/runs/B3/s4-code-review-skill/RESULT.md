# RESULT

The `code-review` skill as a library of two processes, all in events tables (no trigger or handler code):

- `CodeReview` (root): takes `repo`, `fixedPoint`, `specPath`, `trackerDoc`; pins the fixed point, finds the spec, finds the standards, runs the two reviews at once, writes `review.md`.
- `AxisReview` (child, once per axis): one reviewer with a fresh context, its report handed back through the run's shared data.

Ends of `CodeReview`: `reviewed` (`review.md`); `unconfigured` (no tracker document) and `notReviewable` (no usable fixed point), with `status` and `notice` saying why; the engine's `checkFailed`, `failed`, `childFailed`.

## Checks

| check | result |
| --- | --- |
| `check.sh --static` | `static: ok`, 0 warnings: 15/15 states reached, 9 ends witnessed, 12 table leaves |
| `check.sh --static --paths` | 6 paths generated, 6 pass, none "not generated"; the generated files were removed again, since the shell makes its own |
| `check.sh --mapping` | `MAPPING.md: ok` |
| trial paths in `.scratch/paths/`, run with stand-ins in a copy | `issue-spec`, `no-spec`, `repo-missing`, `real-asked-spec` pass (the last is the dry run of the real path) |
| the fakes | both repositories build, their tests pass; the fake `gh` answers issue 45, refuses a command without `-R` |

Validate runs by hand: 1. Check runs: 9 static (2 of them with `--paths`), 2 mapping, 3 on the copy with the trial paths.

**Real agent (step 5b): not run in this turn.** The shell runs `.scratch/paths/real-asked-spec.json`: the user is asked for the fixed point, no spec is found, the user names a file outside the repository, `FindSpec` finds it there, both reviews run.

## Questions

None was asked: the source, else the skill's rules, settled each point below.

## Ambiguities and decisions

| point | decision |
| --- | --- |
| The tracker was not provided: stop, or go on without issues? The source only says to tell the user to run `/setup-matt-pocock-skills`. | The run ends on `unconfigured` with that notice before any work, even when a spec path was given. To go on instead, route `unconfigured` to the fixed point. |
| A bad ref and an empty diff "should fail here". | One end, `notReviewable`; `status` tells `badRef` from `emptyDiff`. The user is not asked for another point: they start again. |
| The user declines to name a fixed point. | The same end, `status` `withdrawn`. |
| The user declines the question about the spec. | Read as "there isn't one": the review goes on with the standards only. |
| The user names a place where no spec is. | They are asked again, with the places tried, without a limit: they can answer that there is none. |
| The user passed a path while the commits refer to an issue. | The source's order: the issue wins, the path is not tried. |
| A missing spec: the sub-agent "will skip and report "no spec available"", or it is skipped with a note in the report. | No Spec child runs; `review.md` says "no spec available" under `## Spec` and in the summary. |
| One review fails while the other succeeds. | The run ends on `childFailed` or `checkFailed` with no `review.md`: the source names no half report. |
| "verbatim or lightly cleaned" | Each reviewer returns its findings as data; the table writes them unchanged, in their order, in one layout. |
| "Quote the spec line for each finding", for behaviour nobody asked for. | The reviewer quotes the spec line the behaviour goes beyond. |
| An output that breaks its format. | Three calls in all, then `checkFailed`; the source names no bound. |

Assumed: the roles `assistant` (the skill's own agent), `standards reviewer`, `spec reviewer`; the source only says "you" and "sub-agent". `repo` is a parameter because an agent works in an empty folder; the source works in the current repository. The spec's text is always copied to `spec.md`, for a path too, so that a quoted line can be compared with it.

## Departures

- A table's `spawn` starts one kind of process, so the two reviewers are one child process, `AxisReview`, with a decision on `axis`, instead of one process per kind. They still run as two children at once, each given its own axis's data only (the Standards reviewer is told by the engine that the parent has a `spec.md`, not what is in it).
- "Under 400 words" is in both prompts; nothing counts the words.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the git repository | `repo` | `fixtures/setup.sh` builds `repos/shop` (commits closing #45, two standards files) and `repos/plain` (no reference, no spec, `CONTRIBUTING.md` only) |
| the tracker document, not given with the source | `trackerDoc` | `fixtures/tracker/issue-tracker.md`, one of several trackers the source allows (GitHub) |
| the tracker | reached through that document | `fixtures/bin/gh`, answering issue 45 |
| a spec the user names | `specPath`, the form | `fixtures/briefs/coupon-codes.md` |

## Not tested

- By no path with a real agent: fetching an issue through `gh`, a spec file found under `docs/`, `specs/` or `.scratch/`, an empty diff, a bad ref.
- By no path at all, proved by the static check only: `revise` with `checkFailed` in the five agent states, `childFailed`, `checkFailed` of `Reviews`.
- By no rule, only by the prompts: that every standards file was found, that the first place holding a spec was not passed over, that a documented standard suppressed a smell, that findings already enforced by tooling were skipped, that a quoted hunk is in the diff, that `worst` is the worst.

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
  CodeReview->>CodeReview_agent: PinFixedPoint (point, repo)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, changedFiles, commits, diffCommand, notice, resolvedSha, status
  CodeReview->>role_user: AskFixedPoint: asks fixedPoint
  role_user-->>CodeReview: answers fixedPoint
  Note over CodeReview: IdentifySpec
  CodeReview->>CodeReview_agent: FindSpec (spec.md, commits, point, repo, specPath, trackerDoc)
  CodeReview_agent-->>CodeReview: spec.md, FindSpec_rounds, searched, specSource
  CodeReview->>role_user: AskSpec: asks spec
  role_user-->>CodeReview: answers spec
  Note over CodeReview: again: AskSpec —located→ FindSpec
  CodeReview->>CodeReview_agent: FindStandards (repo)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, named, standards
  loop each item of constants.axes
    CodeReview->>+AxisReview: Reviews spawns AxisReview (axis, repo, diffCommand, commits, standards, specSource, spec)
      AxisReview->>AxisReview_agent: ReviewStandards (commits, diffCommand, repo, standards)
      AxisReview_agent-->>AxisReview: ReviewStandards_rounds, findings, worst
      AxisReview->>AxisReview_agent: ReviewSpec (commits, diffCommand, repo, spec, specSource)
      AxisReview_agent-->>AxisReview: ReviewSpec_rounds, findings, worst
      AxisReview->>Shared: PublishReport writes reviews/*.md
      AxisReview->>Shared: PublishReport writes reviews/*.txt
      Note over AxisReview: again: ReviewSpec —specReviewed→ PublishReport
    AxisReview-->>-CodeReview: checkFailed | failed | published (Reviews joins)
  end
  Shared-->>CodeReview: Aggregate reads reviews/spec.md
  Shared-->>CodeReview: Aggregate reads reviews/spec.txt
  Shared-->>CodeReview: Aggregate reads reviews/standards.md
  Shared-->>CodeReview: Aggregate reads reviews/standards.txt
  Note over CodeReview: again: AskFixedPoint —pointNamed→ PinFixedPoint
  Note over CodeReview: again: IdentifySpec —noSpec→ FindStandards
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (2 processes, 15/15 states reached, 9 ends witnessed; 12 table leaves, 2397 cases; 15 reads checked)
  time: validate 50 ms, reach 4 ms, triggers 214 ms, dataflow 9 ms; total 314 ms (engine load 35 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## real-agent paths (kept for the trial)
real-asked-spec

## the design session's trial paths (.scratch/paths)
kept 3 of 3
PASS       issue-spec (reviewed)
PASS       no-spec (reviewed)
PASS       repo-missing (failed)

## generated paths (check.sh --static --paths)
time: validate 40 ms, reach 4 ms, triggers 367 ms, dataflow 6 ms, paths 7723 ms; total 8171 ms (engine load 31 ms)
paths: 6 generated for CodeReview (6 pass, 0 fail), 0 not generated; ends 3/3, decision branches 12/12; rows written to 2 stand-in file(s)
  PASS paths/gen-unconfigured.json  end unconfigured (unconfigured, 1 steps, 0 answers)
  PASS paths/gen-notReviewable-1.json  end notReviewable (notReviewable, 3 steps, 1 answers)
  PASS paths/gen-reviewed-1.json  end reviewed (reviewed, 6 steps, 0 answers)
  PASS paths/gen-reviewed-2.json  loop AskSpec:located FindSpec:noneFound (reviewed, 8 steps, 1 answers)
  PASS paths/gen-notReviewable-2.json  loop AskFixedPoint:reask (notReviewable, 3 steps, 2 answers)
  PASS paths/gen-reviewed-3.json  loop AskSpec:reask (reviewed, 8 steps, 2 answers)

## full check (check.sh <work>, every path, scripted)
9 PASS
```

### Review

Verdict: pass.

### Contested

none

### Trial (one path with the real agent)

```
Trial: real-asked-spec with the real agent (check.sh <copy> claude real-asked-spec)
PASS       real-asked-spec (reviewed)

│ Tool calls: 4 · inputTokens 8, outputTokens 62, cacheReadTokens 28780, cacheWriteTokens 11394
└─
── run ab192a9e-79e0-4c62-b890-84a6271dc865 ──
Run control: running, held: 0  [pause | continue | step]
┌─ root.1/ReviewStandards/1/agent-progress
│ Working (claude, claude-sonnet-5-6)
│ 
│ > tool Bash
│ > tool Bash
│ > tool submit_outputs
│ 
│ Tool calls: 3 · inputTokens 6, outputTokens 37, cacheReadTokens 20061, cacheWriteTokens 10797
└─
── run ab192a9e-79e0-4c62-b890-84a6271dc865 ──
Run control: running, held: 0  [pause | continue | step]
┌─ root.1/ReviewStandards/1/agent-progress
│ Working (claude, claude-sonnet-5-6)
│ 
│ > tool Bash
│ > tool Bash
│ > tool submit_outputs
│ > tool StructuredOutput
│ 
│ Tool calls: 4 · inputTokens 8, outputTokens 62, cacheReadTokens 30858, cacheWriteTokens 12098
└─
── run ab192a9e-79e0-4c62-b890-84a6271dc865 ──
Run control: running, held: 0  [pause | continue | step]

── run ab192a9e-79e0-4c62-b890-84a6271dc865 ──
Run control: not live  [pause | continue | step]

run ab192a9e-79e0-4c62-b890-84a6271dc865: ended (reviewed)
route: CodeReview > CheckRequest -pointMissing-> AskFixedPoint -pointNamed-> PinFixedPoint -pinned-> IdentifySpec > FindSpec -noneFound-> AskSpec -located-> FindSpec -found-> FindStandards -listed-> Reviews -reported-> Aggregate -reviewed-> (end)
visits: {"CodeReview":1,"CheckRequest":1,"AskFixedPoint":1,"PinFixedPoint":1,"IdentifySpec":1,"FindSpec":2,"AskSpec":1,"FindStandards":1,"Reviews":1,"Aggregate":1} children: {"AxisReview":2}
vars: {"repo":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s4-code-review-skill/b/trial-1798319638688/.home/real-asked-spec/world/repos/plain","trackerDoc":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s4-code-review-skill/b/trial-1798319638688/.home/real-asked-spec/world/tracker/issue-tracker.md","fixedPoint":"","specPath":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s4-code-review-skill/b/trial-1798319638688/.home/real-asked-spec/world/briefs/coupon-codes.md","point":"main","event":"found","resolvedSha":"d564bb2acf4f093100eee602cfacd8a7eb182f4b","changedFiles":["src/coupon.js"],"commits":["2b9e31f Count loyalty points at checkout","a6356a8 Add coupon codes"],"diffCommand":"git -C '/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s4-code-review-skill/b/trial-1798319638688/.home/real-asked-spec/world/repos/plain' diff 'main...HEAD'","searched":[{"place":"commits","candidate":"","found":false},{"place":"argument","candidate":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s4-code-review-skill/b/trial-1798319638688/.home/real-asked-spec/world/briefs/coupon-codes.md","found":true}],"specSource":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s4-code-review-skill/b/trial-1798319638688/.home/real-asked-spec/world/briefs/coupon-codes.md","standards":["CONTRIBUTING.md"],"named":[{"name":"CODING_STANDARDS.md","paths":[]},{"name":"CONTRIBUTING.md","paths":["CONTRIBUTING.md"]}]}
form fixedPoint#1: Review the changes in /tmp/claude-0/s/447329204693/scratchpad/runs/B3/s4-code-review-skill/b/trial-1798319638688/.home/real-asked-spec/world/repos/plain since w
form spec#1: No spec was found for these changes. Tried: the issues the commits refer to (nothing to try), the place you gave (nothing to try), the spec files of the reposit
root.1: AxisReview > PickAxis -standardsAxis-> ReviewStandards -standardsReviewed-> PublishReport -published-> (end)
root.2: AxisReview > PickAxis -specAxis-> ReviewSpec -specReviewed-> PublishReport -published-> (end)
```

Verified: yes
