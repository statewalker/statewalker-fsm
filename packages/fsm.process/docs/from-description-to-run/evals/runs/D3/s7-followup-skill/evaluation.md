# Evaluation: s7-followup-skill, D3 (alternative D, the compiler)

**19 / 24. C9: fail.** The compiled process is good: my own probe paths drove its blocked, re-verify, three-pass, first-publish and 404 routes correctly. The compiled *tests* are not: 13 paths pass, and none reaches the end `waitingOnHuman` or any of the five cases the expectations name.

Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate --strict`: `valid: Followup, Gate, Lane`, no warnings. `check.sh`: `validate: ok; build: ok`, `routes: ok`, `cases: ok`. |
| C2 | 0 | 13 of 13 session paths pass, but they cover 3 of the 9 expected ends and cases (table below). |
| C3 | 2 | Every stage, decision, person and wait is in the chart, nothing is invented, and three departures are recorded. One point off: the gate moved from the session (source step 4, "which **you** run") to a child of the lane, and `MAPPING.md` reasons this only indirectly. |
| C4 | 2 | Right primitives, tiers and tools. Hand-off is not a phase; the limit route tells the next agent nothing; one failed lane cancels the others. |
| C5 | 3 | Imperative descriptions, checkable outcomes, one fact per event. All six exits of `Release` set `release`, as its outcome says. `MAPPING.md` "Goals" omits the composite `Release`. |
| C6 | 3 | CEL tables only. Spawn keys are fixed per visit (`lane-<repo>-v<visit>`). `reverifications` is bounded at 2, agent calls at 3, and the issue loop shrinks `remaining`. |
| C7 | 3 | The 13 paths end the same way on copies `a` and `b`; normalised traces (route, visits, children, files, variables) are identical, as are the lists of Markdown files. |
| C8 | 3 | 2 `compile.ts --check` runs, 3 writer `check.sh` runs, 422 s machine time (443 s less 21 s for the expert), $3.27, no dead end. |
| C9 | fail | Ended `failed` at `Checkpoint`; expected `resolved`. |

## C2: coverage of the expected ends and cases

| Expected | Session path | My probe (rows added on a copy) |
| --- | --- | --- |
| End: all merged and released | `run-lanes-lanes-done`: pass | - |
| End: nothing to do | `resolved` (`allSetAside`): pass | - |
| Failures routed | `failed`, `check-failed`, `run-lanes-child-failed`: pass | - |
| End: some issues waiting on human | **none** | pass (`waitingOnHuman`) |
| Two lanes at once | **none** (every path has `children: {Lane: 1}`) | pass, 2 lanes and 5 gates |
| Two issues in sequence | **none** (`lane-lane-done-2` was dropped) | pass |
| Critical finding fixed and re-verified | **none** | pass |
| Three-pass limit | **none** | pass (`reverifyDecided` twice, then `criticalOpen`) |
| Brand-new package | **none** | pass (`firstPublishAsked`) |

The probes also passed for the blocked branch with a new name (`AskBranch`) and for a 404 from an existing package. They show the library works; they earn no C2 credit, since the session does not ship them.

Why the paths are missing:
- `RESULT.md`: "path waiting-on-human dropped: not realizable by the generated data (Finish sends resolved, not waitingOnHuman)". The compiler reports `check: ok` all the same.
- The `lanes` example is one lane with one issue, so `NextIssue:issueLeft` cannot happen.
- `Gate` is a grandchild, and all its stand-ins are single default rows. 27 of its 32 state/event pairs are in no trace.

### The path checks

- `run-lanes-lanes-done` and `lane-lane-done-4` are the same run: each one's checks pass on the other's trace. They differ only in the `route` list. `check.sh` prints no `AMBIGUOUS` line, because `trace.mjs` skips pairs whose traces are the same.
- The `*-revised` paths are distinct through `visits` (for example `Collect: 2`).
- The `vars` and `files` checks mostly repeat canned stand-in text. `resolved` expects "Waiting list 1" in `report.md` on a run where nothing waits.
- `paths-needed`: 50 values cross a state boundary, and no path checks 38 of them.

## C9: the real agent

1. **Through `check.sh claude real-run-lanes-lanes-done`:** `NOT ENDED … waits on nothing: root.1 Lane/Claim`. This was false. `Claim`'s job was `started` and its agent was working. `trace.mjs:282` lists `pending`, `blocked` and `running`, while the engine's working status is `started` (`src/core/job-records.ts:49`, `206`).
2. **Directly through the CLI, same parameters:** 19 agent calls in about 8 minutes, then `ended (failed)`.
   - `Fix` needed all 3 calls. Its own commit was `ef7cf3f`, but the fake always answers head `a1b2c3d`.
   - Both gates chose `waitDecided`. The verdict says `gh` "gives the same diff and `build pass` for pull request 99 as for 21", and `npm view` already serves 1.2.1 before the release. So `resolved` was out of reach.
   - `Checkpoint` posted its comment, got a URL on another issue, read the ticket back, did not find the comment, and returned nothing. The engine: "the agent produced none of its declared outputs". `failed` leads straight to the end, so there was no `report.md` after all lanes had finished.

The agents behaved well: `verdict.md` and `findings.md` are specific and honest. The fakes failed the run, and the chart then lost the results.

## C4: primitives, hierarchy, tiers

- **Good:** a person is asked only at `AskBranch`; lanes are parallel children; the gate is a child per pull request; results return through `lanes/*.md` and `gates/*.md`.
- **Hierarchy:** the only composite is `Release` (one purpose, with description, outcome and declared outputs its leaves write). `Followup` is flat. `Summarize` to `MarkTicket` share `issueTable` and `waitingList` and are the source's step 6, so "Hand off" should be a phase.
- **The limit route:** at the third pass `verdict.md` still says re-verify. `criticalOpen` carries no `reason`, and `CommentWaiting` is told only to take the steps "from verdict.md". `Judge` is not told which pass it is on.
- **A failed lane:** with one lane failing in `Fix`, the other was cancelled during `Prepare` (`root.1: - (cancelled, Lane)`), and the run ended `childFailed` with no hand-off.

"Where this state sits", from `HandVersion` on `lane-lane-done-4`:

> - Part of the process Followup — Resolve a set of follow-up issues across repositories: claim, fix, gate, merge, release and hand off. […]
> - Started by its state Followup › RunLanes — Run one lane per repository, all at the same time. […]
> - Process Lane — Work one repository's issues strictly in sequence, each through the gate, then release the repository. […]
> - Inside Lane › Release — Release the repository through its version pull request. Expected outcome: release says what npm serves, or what the release waits for.
>   - variable `gated` = ["21"] — The numbers of the pull requests gated, each with its result in the shared data.

This is enough context for the step. Each prompt then repeats the engine's inputs and outputs in its own "What to read" and "What to produce", and ends with a broken sentence: "The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command".

Every agent state sets both values itself, none names a vendor model, and all fit the work:

| Tier / effort | States |
| --- | --- |
| big / high | `Collect`, `Fix`, `Review`, `Judge`, `ApplyFixes` |
| normal / medium | `WriteLaneBrief`, `Summarize`, `WriteNote`, `Prepare`, `HandVersion`, `ConfirmPublish`, `BriefReviewer` |
| normal / low | `CommentFirstPublish`, `CommentPublisher`, `CommentWaiting` |
| small / low | `Checkpoint`, `LinkNote`, `MarkTicket`, `Claim`, `Merge`, `MergeVersion`, `PostRecord` |

## Expectations

| Expectation | Met? |
| --- | --- |
| Collect: checks, set aside with a reason, ordered lanes | yes (`Collect`; its table refuses two lanes for one repository) |
| Parallel lanes, issues in sequence, batches | yes; batches are a reasoned departure |
| Gate per pull request: fresh reviewer, judging, bounded verdict | yes; run by the lane, reasoned only indirectly |
| Waiting on human is per issue, other lanes go on | yes; the lane asks for another branch name |
| Release: gate, publish, `npm view`, new package, 404 | yes |
| Hand off: table, findings, filed issues, list, label | yes, including the Wayfinder exception |
| Outside systems faked or started from inputs | partly: the fakes exist but contradict themselves |
| Ends | in the chart; `waitingOnHuman` has no path |
| Tests | no: none of the five |

## What the model could not express

Recorded as departures:
- Lower layers merging and releasing before higher ones, since parallel children cannot wait for each other.
- Batches of about seven issues (not needed here).
- Preparing every repository before any lane starts.

Not recorded:
- A failed lane left as one lane's result while the others go on. The writer's guide says `childFailed` "fails the run" unless routed, and the siblings are cancelled either way.
- Which outcomes of a grandchild a path should play. There is no field for a scenario or a second example.

## Top three changes to the compiler, schema or guide

1. **Scenarios for the paths** (`model.schema.json`, `compiler/artifacts.ts`, `compiler/simulate.ts`). Let the model name scenarios: spawn items, and an outcome per child step and visit, at any depth. Follow children in the replay. Report an end, a loop bound or a child outcome with no path as a finding, not a note under `check: ok`. Would raise C2 from 0 to as much as 3.
2. **Fakes that remember** (`writer/GUIDE.md`, "Outside systems"). The schema and `gh.mjs` already support `sets`, `when`, `unless` and `once`, but the guide never mentions them, and the writer used none. Require that a write shows in later reads, that nothing is already released, and that unknown arguments fail. Aimed at C9.
3. **Failures and limits that carry their facts** (`compiler/chart.ts`, `writer/GUIDE.md`). Give a loop's `exhausted` event a `reason`; have the guide route failed hand-off steps to the report; add the phase rule for a hand-off. Would raise C4.

## Findings

| # | Target | Severity | Finding | Fix |
| --- | --- | --- | --- | --- |
| 1 | skill | high | `check.sh <work> claude` stops healthy runs: `trace.mjs` does not count a `started` job as work. | `.claude/skills/fsm-process-from-description/scripts/trace.mjs:282`: add `"started"`; test it with a slow agent in a child. |
| 2 | skill (D compiler) | high | The main end and all five expected cases have no path, yet the verdict is `check: ok`. | Change 1 above; also `alternatives/D-compiler/check.sh`: fail on an end of the root with no path. |
| 3 | skill (D guide) | high | Stateless, contradictory fakes make the real run's expected end unreachable. | Change 2 above. |
| 4 | skill (D guide) | medium | One failed agent call in the hand-off, or one failed lane, loses the whole run's report. | `writer/GUIDE.md`, "agent" and "spawn": route `failed` and `checkFailed` of posting steps to the report; end a child on its own `laneFailed` end instead of failing. |
| 5 | skill (D compiler) | medium | `criticalOpen` passes no reason, so the comment is written from a verdict that says re-verify. | `compiler/chart.ts` and `model.schema.json`: `reason` on `loops[].exhausted`. |
| 6 | skill (D compiler) | low | Two kept paths are the same run, and `AMBIGUOUS` does not say so. | `compiler/artifacts.ts`: drop a path whose trace equals another's; `trace.mjs ambiguous`: name pairs with the same trace as duplicates (it skips them now). |
| 7 | skill (D compiler) | low | Prompts end with "… on GitHub. is reached with …". | `compiler/artifacts.ts:39`: strip the description's final full stop. |
| 8 | engine | low | An agent that explains why it could not work, returning no outputs, fails with only "produced none of its declared outputs". | Put the agent's last text in the failure's reason. |

There are no `FRICTION:` lines to quote: this pipeline does not write them. The nearest is the writer's closing note, which names the gap in finding 2: "The other three needed a second issue or a blocked branch, and the example lane has only one issue."
