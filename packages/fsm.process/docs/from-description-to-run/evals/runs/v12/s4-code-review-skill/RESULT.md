# RESULT

The `code-review` skill is now two processes, `CodeReview` and `AxisReview`.

**Read this first**

- The run's `verified` flag is true, but the check's summary counts **1 error**: the strict data-scope rule D5 on `CodeReview/SpecSource`. It was treated as advisory and left for the owner (see Contested checks).
- Because `validate --strict` fails on that error, **no execution path was generated or run**. Routes are proved statically only.
- There are 5 `READ BEFORE WRITE` warnings.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: 1 error(s), 5 warning(s) (2 processes, 18/18 states reached, 11 ends witnessed; 14 table leaves, 1063 cases (+3 events produced only with route data); 11 reads checked)
  time: validate 74 ms, reach 10 ms, triggers 189 ms, dataflow 26 ms; total 543 ms (engine load 244 ms)
  errors: 1 VALID D5 (strict)
  warnings: 5 DATA READ BEFORE WRITE
ERROR VALID D5 (strict)   CodeReview/SpecSource: "SpecSource" shares 2 cells inside and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
warn  DATA  READ BEFORE WRITE AxisReview/PublishReport file:/report.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: PickAxis:standardsSide StandardsReview:drafted)
warn  DATA  READ BEFORE WRITE CodeReview/CaptureDiff pinnedFixedPoint: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned)
warn  DATA  READ BEFORE WRITE CodeReview/FindSpec commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned CaptureDiff:captured)
warn  DATA  READ BEFORE WRITE CodeReview/ReviewAxes commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned CaptureDiff:captured FindSpec:found FindStandards:listed)
warn  DATA  READ BEFORE WRITE CodeReview/ReviewAxes spec: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned CaptureDiff:captured FindSpec:found FindStandards:listed)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

`verified`: true. The check did not time out and no stage failed. The one `ERROR` line:

```
ERROR VALID D5 (strict)   CodeReview/SpecSource: "SpecSource" shares 2 cells inside and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
```

## Contested checks

No stage settled these; they are for the owner to judge.

| stage | check | reason |
| --- | --- | --- |
| Validate | `data scope: warning D5 CodeReview CodeReview/SpecSource: "SpecSource" shares 2 cells inside and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports)` | a data-scope warning (validate --strict): advisory, left for the owner |
| Verify | `ERROR VALID D5 (strict) CodeReview/SpecSource: "SpecSource" shares 2 cells inside and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells` | a data-scope warning (validate --strict): advisory, left for the owner |
| Verify | `paths: not generated (validate --strict fails: check.sh would not run the paths)` | the path generator could not make this path: its route is proved statically only |

## Verification

From the final `logs/check/summary.txt`:

```
static: 1 error(s), 5 warning(s) (2 processes, 18/18 states reached, 11 ends witnessed; 14 table leaves, 1063 cases (+3 events produced only with route data); 11 reads checked)
ERROR VALID D5 (strict)   CodeReview/SpecSource: "SpecSource" shares 2 cells inside and 6 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
warn  DATA  READ BEFORE WRITE AxisReview/PublishReport file:/report.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: PickAxis:standardsSide StandardsReview:drafted)
warn  DATA  READ BEFORE WRITE CodeReview/CaptureDiff pinnedFixedPoint: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned)
warn  DATA  READ BEFORE WRITE CodeReview/FindSpec commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned CaptureDiff:captured)
warn  DATA  READ BEFORE WRITE CodeReview/ReviewAxes commits: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned CaptureDiff:captured FindSpec:found FindStandards:listed)
warn  DATA  READ BEFORE WRITE CodeReview/ReviewAxes spec: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckTracker:provided PinFixedPoint:pinned CaptureDiff:captured FindSpec:found FindStandards:listed)
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

What the static check shows: all 18 states are reached and 11 ends have a witness. No error was reported on triggers (whether each is deterministic and can produce the events its transitions need).

What it does not show:

- **No path was run**, so no route has been executed end to end. No path was written by an agent either.
- **Not every read is proved written on the way in.** The 5 warnings are reads that only a conditional write precedes. From reading the table conditions (my reading, not a proof), each looks covered:
  - `pinnedFixedPoint`: `pinned` requires it to be non-empty, and `specified` sets it.
  - `commits`: `captured` requires it to be non-empty.
  - `spec`: `found` and `read` require it to be non-empty, and `noSpec` and `declined` set it to "".
  - `report.md`: `drafted` requires the file to exist.
- **The report checks are partial.** `AxisReview` checks look for length, part names and quoted spec lines. `CodeReview/Aggregate` checks the two headings, the missing-spec note and a last `Summary:` line. No check shows that reports are kept verbatim, that findings are not merged or reranked, or that the totals and worst issues are right.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `data:tracker-doc` | How does the run receive the tracker doc, and what shows that no issue tracker was provided? | A path given at start, defaulting to the usual place in the repository (docs/agents/issue-tracker.md). If no readable, non-empty file is there, no tracker was provided. The text only says "The issue tracker should have been provided to you", so it is an input, not something the review goes searching for. | assume | expert |
| `data:standards-spec` | The Standards prompt does not include the spec, yet one baseline smell is judged against it. Should the Standards sub-agent get the spec? | No: it gets only what the prompt list names, and judges this smell from the diff and commit list. The text lists that prompt's contents as the diff command, commit list, standards files, smell baseline and brief, without the spec, and the axes are kept apart "so they don't pollute each other's context". The smell is only a judgement call; scope creep against the spec is the Spec axis's job. | fact | expert |
| `outside:tracker-doc-location` | Where does the run find the tracker doc, whose presence would also show that the issue tracker has been provided? | A file in the reviewed repository, at a path given by a run parameter (default docs/agents/issue-tracker.md). The text does not name the location; this is where I would expect the setup skill to leave it, and the parameter covers repositories that keep it elsewhere. | assume | expert |
| `states:route:CheckTracker` | When the issue tracker was not provided, does the review stop after telling the user to run the setup, or go on without the tracker? | Stop: the run ends setupNeeded with the message to run `/setup-matt-pocock-skills`. The text does not say "stop" outright, but it treats the tracker as a precondition stated before the process begins, and without it the first place to look for the spec cannot be used. | assume | expert |
| `states:decline-after:AskSpec` | What happens when the user declines to answer where the spec is, neither naming a place nor saying there isn't one? | The spec counts as missing: the review goes on with the Standards axis alone, and the final report notes "no spec available". The text covers only the user saying there isn't one, but the Standards review is still useful without a spec, so ending the run would lose it for no gain. | assume | expert |
| `states:condition:AskSpec` | When the user says where the spec is, must something be found at that place before the review goes on? | Yes: when nothing can be read there, the user is asked again, and can still say there is no spec. The text does not require this check for the spec, but it follows the principle of step 1, that bad input "should fail here, not inside two parallel sub-agents". | assume | expert |
| `states:bound:StandardsReview` | How many times in all may a report (the Standards sub-agent's, the Spec sub-agent's or the final one) be written when it keeps failing its check, before the work ends? | 3 times in all for each report. The text sets no limit; three gives two chances to correct a report, and a report still failing after that is unlikely to be fixed by repeating. | assume | expert |
| `gap:conflict:I31+I62` | Which rule wins: With no spec, I31 has the Spec sub-agent skip and report "no spec available"; I62 does not start the Spec sub-agent and notes the missing spec in the final report. I62 wins, as the more specific one about starting the sub-agents: none is started, and Aggregate writes "no spec available" under `## Spec`.? | I62 wins: no Spec sub-agent is started. The text says "If the spec is missing, skip the Spec sub-agent and note this in the final report." The final report says "no spec available" under `## Spec`, so the outcome I31 wants is kept. | fact | expert |
| `gap:conflict:I1+I18` | Which rule wins: I1 offers the review for work-in-progress changes; I18 compares the merge-base with HEAD, which leaves out uncommitted changes. I18 wins, as the more specific one: only committed changes are reviewed, and a branch with uncommitted changes alone has an empty diff and ends notReviewed.? | I18 wins: only committed changes are reviewed. The text defines the review as of "the diff between `HEAD` and a fixed point" and fixes the command as `git diff <fixed-point>...HEAD`; work-in-progress is read as commits on an unfinished branch. With uncommitted changes alone the diff is empty, and "A bad ref or empty diff should fail here", so the run ends notReviewed. | fact | expert |

No question is left open.

### Assumptions

Each `assume` answer above is an assumption of the result, with its reason:

- `data:tracker-doc`: the tracker doc is an input path; the source only says the tracker "should have been provided".
- `outside:tracker-doc-location`: the default `docs/agents/issue-tracker.md` is not named by the source; the parameter covers other layouts.
- `states:route:CheckTracker`: the run stops without a tracker, as it is a precondition and the first spec source needs it.
- `states:decline-after:AskSpec`: declining counts as no spec, so the Standards review is not lost. The recommendation was to end `notReviewed`.
- `states:condition:AskSpec`: a named place must be readable, so bad input fails before the sub-agents. The recommendation was to pass the place on as given.
- `states:bound:StandardsReview`: 3 attempts per report; the source sets no limit.

Also assumed by the design, with no question asked: agent states end `timedOut` after 20 minutes, and every agent state has 3 attempts before `checkFailed`. The source states neither.

## Outside resources and fakes

These fakes are specified; none is built in this folder.

| resource | fake |
| --- | --- |
| git repository (read only) | a plain repository with a base commit and a branch of commits, some naming issues; variants with no standards, no spec, an unreadable spec path, a bad ref, an empty diff, uncommitted changes only |
| issue tracker (read only) | a script standing in for the tracker's command-line tool, serving issues from files and logging each call |
| tracker doc | `docs/agents/issue-tracker.md` in the fake repository, naming the fake tool; variants absent, empty, at another path |
| `/setup-matt-pocock-skills` | none needed: a test checks the message names it |

## Ambiguities of the source

| ambiguity | decision |
| --- | --- |
| with no spec, the Spec sub-agent "will skip and report" it, or is skipped altogether | no Spec child is started; the final report says "no spec available" |
| "work-in-progress changes" against a three-dot diff to `HEAD` | only committed changes are reviewed; uncommitted changes alone end `notReviewed` |
| the Standards prompt has no spec, yet one smell is judged against it | the Standards side gets no spec |
| "tell the user to run" setup does not say to stop | the run ends `setupNeeded` |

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
  CodeReview->>CodeReview_agent: CheckTracker (issueTracker, repository)
  CodeReview_agent-->>CodeReview: CheckTracker_rounds, message, trackerBytes
  Note over CodeReview: PinChange
  CodeReview->>CodeReview_agent: PinFixedPoint (fixedPoint, request)
  CodeReview_agent-->>CodeReview: PinFixedPoint_rounds, pinnedFixedPoint
  CodeReview->>CodeReview_agent: CaptureDiff (pinnedFixedPoint, repository)
  CodeReview_agent-->>CodeReview: CaptureDiff_rounds, commits, diffCommand, diffEmpty, fixedPointResolves, reason
  CodeReview->>role_user: AskFixedPoint: asks askFixedPoint
  role_user-->>CodeReview: answers askFixedPoint
  Note over CodeReview: again: AskFixedPoint —specified→ CaptureDiff
  Note over CodeReview: SpecSource
  CodeReview->>CodeReview_agent: FindSpec (commits, issueTracker, repository, request, specPath)
  CodeReview_agent-->>CodeReview: FindSpec_rounds, spec, specMissing, specNote
  CodeReview->>role_user: AskSpec: asks askSpec
  role_user-->>CodeReview: answers askSpec
  CodeReview->>CodeReview_agent: ReadSpec (issueTracker, repository, specPlace)
  CodeReview_agent-->>CodeReview: ReadSpec_rounds, spec, specMissing, specNote
  Note over CodeReview: again: ReadSpec —unreadable→ AskSpec
  CodeReview->>CodeReview_agent: FindStandards (repository)
  CodeReview_agent-->>CodeReview: FindStandards_rounds, namedStandards, standardsFiles
  loop each item of ["standards", "spec"]
    CodeReview->>+AxisReview: ReviewAxes spawns AxisReview (axis, repository, diffCommand, commits, standardsFiles, spec)
      AxisReview->>AxisReview_agent: StandardsReview (report.md, commits, diffCommand, repository, standardsFiles)
      AxisReview_agent-->>AxisReview: report.md, StandardsReview_rounds, standardsFindings
      AxisReview->>AxisReview_agent: SpecReview (report.md, commits, diffCommand, repository, spec)
      AxisReview_agent-->>AxisReview: report.md, SpecReview_rounds, specFindings
      AxisReview->>Shared: PublishReport writes *-report.md
      Note over AxisReview: again: SpecReview —drafted→ PublishReport
    AxisReview-->>-CodeReview: checkFailed | failed | timedOut | reported (ReviewAxes joins)
  end
  CodeReview->>CodeReview_agent: Aggregate (specMissing)
  CodeReview_agent-->>CodeReview: Aggregate_rounds, report
  Note over CodeReview: again: SpecSource —noSpec→ FindStandards
  Note over CodeReview: again: SpecSource —declined→ FindStandards
  Note over CodeReview: again: SpecSource —read→ FindStandards
```

## Library

Tables only: 14 table leaves, 24 rules, no code.

- `CodeReview`: 10 table leaves, 19 rules; `${}` 2, `spawn` 1, `write` 0; agent states by tier: small 4, normal 3; by effort: low 4, medium 3.
- `AxisReview`: 4 table leaves, 5 rules; `${}` 0, `spawn` 0, `write` 1; agent states by tier: normal 2; by effort: medium 2.

## Departures

None: the tables express the whole source.

This is what `logs/residue.json` records. The limits of the checks are listed under Verification.

## Files

- `MAPPING.md`, `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/exit.txt`
- `logs/check/run.txt`
- `logs/check/static.json`
- `logs/check/static.txt`
- `logs/check/summary.txt`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`
- `processes/AxisReview/process.fsm.json`
- `processes/AxisReview/process.json`
- `processes/AxisReview/prompts/SpecReview.md`
- `processes/AxisReview/prompts/StandardsReview.md`
- `processes/CodeReview/process.fsm.json`
- `processes/CodeReview/process.json`
- `processes/CodeReview/prompts/Aggregate.md`
- `processes/CodeReview/prompts/CaptureDiff.md`
- `processes/CodeReview/prompts/CheckTracker.md`
- `processes/CodeReview/prompts/FindSpec.md`
- `processes/CodeReview/prompts/FindStandards.md`
- `processes/CodeReview/prompts/PinFixedPoint.md`
- `processes/CodeReview/prompts/ReadSpec.md`
- `processes/cases.json`

## Next step

Run the library with the real agents on a real input: a repository with a branch, a tracker doc and a spec. With no generated path run, this is also the first execution of any route.
