# Evaluation: s7-followup-skill, run D4 (alternative D, the compiler)

**Total: 17 / 24. C9: fail.** The chart handles the hard cases of the source, but the delivered paths prove almost none of them, and a real-agent run ends `failed` without a report.

Everything was rerun on fresh copies with a frozen copy of the skill's scripts. The folder has no `FRICTION:` lines; friction is quoted from the writer's closing note in `logs/d/fix-transcript.txt`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: Followup, Lane`, no warning. `check.sh` on both copies: `validate: ok; build: ok`. |
| C2 | 0 | All 13 scripted paths pass, but they cover 4 of the 10 expected ends and tests (table below). Counting `waiting-on-human`, whose report says "Nothing.", would make it 5 of 10 and a score of 1. |
| C3 | 2 | Every stage, person and branch of the source is in the chart, and four departures are declared. One point off: the gate runs inside the lane and `MAPPING.md` does not say why. |
| C4 | 2 | Right primitives: a form for the branch name, tables for data decisions, one child per repository, shared files for the lanes' results. But both charts are flat, the gate is written twice, and the tiers follow the role. This is the low end of a 2. |
| C5 | 2 | Descriptions are imperatives and events name one fact. Four decision outcomes describe routing, and the root outcome is false on the failure ends. |
| C6 | 3 | CEL tables only: `cases: ok (37 table leaves, 46514 cases)`. Agent send-backs stop at 3 calls, gate loops at 3 passes, reproductions at 2. The only imports are the stand-in player and its rows. |
| C7 | 3 | Copies `a` and `b`: same ends, routes and instance counts, and identical Markdown files on every path. Recompiling `model.json` gives the delivered `processes/` and `paths/` again. |
| C8 | 2 | 5 `compile --check` runs, 5 `check.sh` runs, no dead end. Machine time 670 s (699 s less 29 s for the expert), $4.66. |
| C9 | fail | Expected `resolved`, got `failed` |

## C2: the expected paths

| Expected | Delivered path | On the unchanged chart |
| --- | --- | --- |
| All merged and released | `run-lanes-lanes-resolved` (one lane, one issue) | passes |
| Some issues waiting on human, with the list | none: `waiting-on-human` starts no lane and its list is empty | passes in the probes below |
| Nothing to do | `resolved` | passes |
| An agent fails | `failed` | passes |
| A child fails | `run-lanes-child-failed` | passes |
| Two lanes at once | none | evaluator's probe passes |
| Two issues in sequence | none | evaluator's probe passes: Lane goes round `MoreIssues -issuesLeft-> TakeIssue` |
| A critical finding fixed and re-verified | none | evaluator's probe passes |
| The three-pass limit | none | evaluator's probe passes: `Judge -passesSpent-> ParkIssue`, the other lane releases |
| A brand-new package | none | evaluator's probe passes: `RouteRelease -firstPublish-> PostReleaseWait` |

The probes add stand-in rows and path files on a scratch copy. They show the design is sound, but they are not the session's work and do not count for the score.

## C9

The first two runs were stopped by a bug in the skill's own script: `check.sh` reported `waits on nothing: root.1 Lane/Fix` while the agent was working (last finding). The result comes from a third run, with that one line of `trace.mjs` corrected on a scratch copy:

`Collect -collected-> Prepare -> BriefLanes -> RunLanes -laneWaits-> Collate -> RootKnown -> Checkpoint -> WriteNote -noteWritten-> CommitNote -failed-> (end)`

`Lane: TakeIssue -> Fix -stuck-> ParkIssue -> RestOfLane -noneLeft-> OpenVersion -noVersion-> HandBack -> LaneEnd -waitingOnHuman-> (end)`

- **Why it left the expected route:** the fake repository has no remote. Fix wrote the test and the fix, could not push, and rightly returned `stuck`.
- **Why it failed:** CommitNote could not push the note either. Its only outcome is `noteLinked`, so the run failed before `report.md` was written.
- **What the agents wrote is good:** `waiting.md` and `handoff.md` give the local commit, the exact errors and numbered next steps. The person never gets them as a report.
- Nine agent calls ran. The gate, the merge and the release were never reached by a real agent.

## Hierarchy and context

From `run-lanes-lanes-resolved`, `root.1/jobs/agent.Judge.1.json` (the variable's value is cut here):

> ## Where this state sits
>
> - Part of the process Followup — Resolve a set of follow-up issues across repositories: collect them, prepare the repositories, run one lane per repository and hand off. Expected outcome: report.md says of every issue that it is merged and closed, set aside, or waiting on human with the exact steps.
> - Started by its state Followup › RunLanes — Run one lane per repository, all at once. […]
>   - variable `laneRuns` = […]
>   - `lane-brief.md` (the parent's file, not in your folder) — The brief every lane works from.
> - Process Lane — Resolve one repository's issues strictly in sequence, each through the merge gate, then release the repository. […]

The parent's context reaches the lane well. Nothing describes the gate as a stage, because the compiler dissolved the writer's Gate phase. Inputs and outputs are declared and described on each agent state. Prompts for ParkIssue, ParkRest, MergeFix, MergeVersion, ConfirmPublish, PostReleaseWait and MarkTicket point to the parameter `workspace`, which those states do not have as an input.

## Agent states

| State | Tier / effort | Judgement |
| --- | --- | --- |
| Followup/Collect | big / high | too high: checks and ordering by given rules, normal / medium |
| Followup/Prepare | big / high | fault: lists bugs and copies release notes |
| Followup/BriefLanes | big / high | fault: fills a template from data |
| Followup/WriteNote | big / high | too high: writing to a template, normal / medium |
| Followup/Checkpoint, CommitNote, MarkTicket | small / low | fits |
| Lane/Fix, FixCritical, FixVersion | big / high | fits: code across files |
| Lane/ApplyVerdict | big / high | fits: applies the verdict's fixes |
| Lane/ApplyVersionVerdict | big / high | high for a version pull request |
| Lane/NameRisk | big / high | too high: names risk classes from a rubric |
| Lane/Review, ReviewVersion | big / high | defensible: tries to break the change |
| Lane/Judge, JudgeVersion | big / high | too high by the rubric: judging against rules, normal / medium |
| Lane/OpenVersion | big / high | fault: finds a pull request and reads its CI |
| Lane/ConfirmPublish | big / high | fault: polls a job and runs `npm view` |
| Lane/MergeFix, ParkIssue, ParkRest, MergeVersion, PostReleaseWait | small / low | fits |

Every state has a tier and an effort, and none names a vendor's model.

## Path checks

- Every scripted path pins its route, and `check.sh` printed no `AMBIGUOUS` line.
- File checks are headings that the code always writes (`report.md`) or the state's own rule already demands (`handoff.md`), so they add nothing. `waiting-on-human` passes with a report that contradicts its end.
- `paths-needed`: 28 of 35 values that cross a state boundary are checked by no path, among them the lanes, the issues and the verdict.
- 11 of 41 Followup pairs and 81 of 99 Lane pairs are unproved. The writer says so itself: "81 of its 99 step-and-event pairs pass the route and rule checks but no stand-in path runs them."

## Expectations

| Expectation | Met | Where |
| --- | --- | --- |
| Collect: checks, reasons, ordered lanes | yes | Collect's rule: each issue in one lane or in `setAside`, never both |
| Parallel lanes, issues in sequence, batches | yes | RunLanes; TakeIssue and MoreIssues; `batchSize` 7 |
| Gate per pull request, bounded, fresh reviewer | mostly | All there, but in the lane without a stated reason |
| Waiting on human stops the lane, not the run | yes | AskBranch, ParkRest; the handoff waits until the person answers |
| Release with its two branches | yes | RouteRelease `firstPublish`, ConfirmPublish `publisherMissing` |
| Hand off with the four lists and the label | yes | Collate, WriteNote, MarkTicket, Report |
| Outside systems faked | partly | `gh` and `npm` are; the repository has no remote |
| Ends and failures routed | partly | Ends yes; one failed lane or an uncommitted note loses the report |
| Tests | no | None of the five |

## What the model could not express

- An order between handbacks of parallel lanes: the lower layer is not put first when two are ready together (departure, declared).
- A wait on CI or a publish job as a state of its own: the agent polls inside its step (departure, declared).
- Batches as separate agents: a batch is only a number on each issue (departure, declared; each issue is its own agent call, so the reason for batches is gone).
- A gate shared by the issue pull requests and the version pull request: its steps are written twice (departure, declared). A child process could have expressed it.

The source asks nothing else that the library lacks. The writer's note names only the first as not expressible.

## Top three changes

1. **alternatives/D-compiler/compiler/simulate.ts and alternatives/D-compiler/compiler/artifacts.ts**: Leave a child's decision open when it reads a cell the child writes, and replay the child's sets along its route, so routes inside a spawned process get paths. Effect: C2 0 to 2 or 3 (several lanes and issues also need an example with two of each: add that to writer/GUIDE.md).
2. **alternatives/D-compiler/writer/GUIDE.md**: Tier and effort by each step's work; a repeated stage is a child process. With chart.ts, prunePhases, keeping a phase whose outcome its steps write. Effect: C4 2 to 3.
3. **alternatives/D-compiler/compiler/artifacts.ts and alternatives/D-compiler/writer/GUIDE.md**: Give each git fake a bare origin, and give effect steps after the main result a 'could not' outcome that still reaches the report. Effect: C9 fail to pass, once trace.mjs is fixed.

## Findings

1. **high** (skill). Compiler: no generated path shows the Lane process doing anything but its straight route. RESULT.md: 'lane-review-passes: no item's parameters take Lane that way', and the same for 10 more Lane routes; 81 of 99 Lane pairs are unproved. None of the five expected tests has a path: two lanes at once, two issues in sequence, a critical finding re-verified, the three-pass limit, a brand-new package. The chart does run all five: the evaluator's own stand-in paths pass on it unchanged. Cause: decider() evaluates a child's decisions on the spawn parameters only, so a cell the child writes later counts as absent, and guards like has(vars.waiting) answer 'resolved' or 'versionReady' for good. Every route through ParkIssue, PostReleaseWait or firstPublish is then refused.
   Fix: alternatives/D-compiler/compiler/simulate.ts, decider: return undefined when the decision reads a cell the child writes itself; use that only in `agrees` (compiler/artifacts.ts), not in `natural`. Then replay the child's `set`s along its own route, so LaneEnd and the parent's laneWaits follow from them. Tried in part on a scratch copy (the first change, applied everywhere): paths go from 13 to 24 and the lanes take the intended routes, but all 11 new paths fail because they still expect LaneEnd:resolved, and three existing paths break on RouteRelease. Both parts are needed.
2. **high** (skill). Writer: a side step's failure throws the report away. In the real-agent run CommitNote could not push the note, its only outcome is noteLinked, and the run ended `failed` with no report.md, although waiting.md already held exact steps for the human. In the same way one lane whose agent fails sends childFailed and ends the run with no handoff; in the evaluator's probe the other lane was cut off in Fix. The source wants every issue to end merged or waiting on human, and the model's own assumption says such a lane 'does not stop the others'; that holds only for checkFailed.
   Fix: alternatives/D-compiler/writer/GUIDE.md: an effect step after the main result needs an outcome for 'could not', which goes on to the report with the reason; and give a spawn's childFailed a route to the handoff when the source keeps the other items going. compiler/model.ts could warn when a step's failure skips the step that writes the root's declared output.
3. **high** (skill). Compiler: the fake repository cannot be pushed, so the real-agent path cannot reach its expected end. fixtures/setup.sh runs git init with no remote. Fix reported "fatal: 'origin' does not appear to be a git repository" and rightly returned stuck. real-resolved expects resolved. The gh fake also lacks repo view, auth status and label list, does not show a comment after it is posted, and the npm fake shadows npm test.
   Fix: alternatives/D-compiler/compiler/artifacts.ts (the setup.sh writer, near line 471): create a bare repository beside each `git` fake and add it as origin with main pushed. alternatives/D-compiler/writer/GUIDE.md, Outside systems: list the calls a repository fake must answer, and let the npm fake pass `test` and `run` through to the real npm.
4. **medium** (skill). Compiler and writer: the path waiting-on-human checks a contradiction. It ends waitingOnHuman while its report.md says 'Waiting on human: Nothing.', because the stand-in returns humanNeeded true with waits false on every issue set aside. The path passes because it checks only headings. Collect's rule never compares humanNeeded with setAside.
   Fix: alternatives/D-compiler/writer/GUIDE.md: a flag that summarises a list is computed with `set`, not returned by the agent (humanNeeded = setAside.exists(a, a.waits)). alternatives/D-compiler/compiler/simulate.ts: check one line of data in each written file, not only its headings.
5. **medium** (skill). Writer: tiers follow the role, not the work. 16 of 24 agent states run on big/high and none on normal. Prepare (list bugs, copy release notes), BriefLanes (fill a template), OpenVersion (find a pull request, read CI) and ConfirmPublish (poll a job, run npm view) are mechanical steps on big/high. Collect, NameRisk, Review, Judge and WriteNote judge or write against rules, which is normal/medium work.
   Fix: alternatives/D-compiler/writer/GUIDE.md, agent: set tier and effort on each step by its work, with the rubric's three lines; the role only gives a default. alternatives/D-compiler/compiler/model.ts: warn when more than half the agent steps inherit big/high.
6. **medium** (skill). Compiler: both charts are flat (13 leaves in Followup, 24 in Lane), with no composite. The writer had modelled the gate as a phase; the compiler removed it: 'Lane/Gate: dissolved into its parent: it shares 2 cell(s) inside while 13 cross it'. The writer then copied the gate's steps for the version pull request (ReviewVersion, JudgeVersion, FixVersion, ApplyVersionVerdict). A Judge call sees only Followup, RunLanes and Lane above it, and nothing about the gate.
   Fix: alternatives/D-compiler/compiler/chart.ts, prunePhases: keep a phase that shares at least one cell and whose outcome its steps write; report a wide contract instead of dissolving it. alternatives/D-compiler/writer/GUIDE.md: a stage the source runs in two places is a child process of its own (here Gate, started per pull request).
7. **low** (skill). Writer: the source has the parent session run the gate. Here Lane runs it inline, in session-role states. MAPPING.md explains why the steps appear twice but not why the gate sits in the lane. The `waits` field and humanNeeded in Collect are also additions the writer admits it did not list: 'The source doesn't ask for this, and I haven't listed it in the model's assumptions.'
   Fix: alternatives/D-compiler/writer/GUIDE.md, departures: work the source gives to one actor and the model puts in another process is a departure with its reason; every added field is an assumption.
8. **low** (skill). Writer: decision outcomes describe routing instead of a fact: 'A list with items gets the root ticket marked for the human.' (WaitingListed), and the same in RootKnown, RestOfLane, RouteRelease. The root outcome, that report.md says how every issue ended, does not hold for the ends failed, checkFailed and childFailed.
   Fix: alternatives/D-compiler/writer/GUIDE.md, decision: the outcome names the cell and the values that decide.
9. **high** (skill). Skill script: check.sh stops healthy real-agent runs. Two C9 runs ended 'NOT ENDED … waits on nothing: root.1 Lane/Fix' while the agent was working. trace.mjs, waits, treats only pending, blocked and running jobs as live, but the engine's status for an agent call in progress is `started` (src/core/job-records.ts:49). An agent quiet for 6 seconds is therefore killed.
   Fix: .claude/skills/fsm-process-from-description/scripts/trace.mjs, waits: add "started" to the live statuses. With that one change on a scratch copy the run went on to an end.
