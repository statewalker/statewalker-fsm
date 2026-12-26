# RESULT

The `followup` agent skill as a library of four processes, events tables only (no trigger or handler code). In the Designer's last check, `validate --strict` gives no error and no warning, and both generated smoke paths pass with scripted stand-ins. **No real agent has run it** (step 5b was not done), and a good part of `Lane` has never run even scripted: see `## Untested`. Before a real run, read the first item of `## Findings left` (the 4-second look).

The Designer ran the check script 7 times in all (4 on the first visit, 3 on the second), each with one `validate --strict`.

## Processes

| process | purpose | states | spawns |
| --- | --- | --- | --- |
| `FollowUp` (start here) | the session's run: collect, prepare, start the lanes, gather, hand off. Ends `resolved` or `waitingOnHuman` | `CollectIssues`, `PrepareRepositories`, `StartLanes`, `RunLanes`, `GatherResults`, `HandOff`, `HandOffSetAside`, `ReportToHuman` | `Lane`, one per repository, all at once |
| `Lane` | one repository: its issues strictly in order, then its release. Always ends `laneDone`, its result in the shared `lanes/<slug>.json` | `OpenLane`, `NextIssue`, `FixIssue`, `GatePullRequest`, `TakeVerdict`, `CheckLanding`, `MergePullRequest`, `MarkWaiting`, `AskBranchName`, `SettleMerged`, `MarkUnstarted`, `CloseLane`; composite `Release`: `AnyMerged`, `OpenVersionPullRequest`, `GateVersion`, `TakeVersionVerdict`, `CheckFirstPublish`, `CheckReleaseOrder`, `MergeVersion`, `AwaitPublish`, `RerunPublish`, `ConfirmVersions`, `CommentWaiting` | `Gate` (issue and version pull requests), `LaneWatch` |
| `Gate` | the merge gate on one pull request, at most `maxPasses` reviewer runs. Ends `mergeDecided` or `waitingOnHuman`, its verdict in the shared `gates/<key>.json` | `OpenGate`, `NameRisk`, `ReviewPullRequest`, `JudgeFindings`, `ApplyFix`, `PassGate`, `HoldGate` | none |
| `LaneWatch` | beside the branch-name question: is the blocking pull request merged, is everything else finished | `LookAtLanes`, `CheckBlocker` | none |

Start parameters: `request`, `docs`, `skillFolder`, `workspace`; with defaults `ciWaitMinutes` 60, `npmWaitMinutes` 10, `maxPasses` 3.

`FollowUp` also stops on `failed` or `checkFailed` when an agent fails in one of the session's own steps.

## Owner answers

| id | answer that held | honoured by |
| --- | --- | --- |
| q1 | all lanes start at once; a higher pull request waits only for a lower change it needs that is not released; version pull requests merge in layer order; if the lower layer is blocked on a human, only what needs its change waits on the human | `FollowUp/RunLanes`; `Lane/CheckLanding`, `CheckReleaseOrder` (`clear`, `lowerBlocked`, `recheck`) |
| q2 | on a decline the lane stops and its unstarted issues wait on the human, naming the pull request; no deadline; unanswered when all else is finished, the question goes on the waiting list; if the blocker is merged meanwhile, the lane continues on the same branch | `Lane/AskBranchName` (`declined`, `unanswered`, `blockerMerged`), `MarkUnstarted`, `SettleMerged`; `LaneWatch` |
| q3 | release whenever at least one pull request merged, also after an early stop; a brand-new package's version pull request stays open | `Lane/AnyMerged`, `CheckFirstPublish` |
| q4 | a publish failure that looks like a flake is re-run once and filed; any other, or a second, waits on the human with job, error and step; versions still missing after about 10 minutes are not released | `Lane/AwaitPublish` (`flaked` only while `reruns` is 0), `RerunPublish`, `ConfirmVersions`, `CommentWaiting` |
| q5 | 60 minutes per wait, one re-run of a suspected flake; the lane fixes red CI it caused; no green CI leaves the pull request open and the issue waiting on the human | `ciWaitMinutes`; `ciNotGreen` in `Lane/FixIssue`, `Gate/ApplyFix`, `Lane/OpenVersionPullRequest`; the single CI re-run is in the prompts only |
| q6 | every reviewer run counts as one of the three passes; unproven after the third waits on the human | `Gate/JudgeFindings` (`reproduce` raises `pass`; at `maxPasses` only merging or `waitingOnHuman` is left) |
| q7 | no root ticket is created; no checkpoint, link or label then; the report holds the table and the list | `FollowUp/HandOff` and `HandOffSetAside` (the rules check that the URL and label are empty); each waiting issue's comment by `Lane/MarkWaiting`, `MarkUnstarted` |

## Ambiguities and decisions

| source | reading taken |
| --- | --- |
| "bugs before features" against "an issue that another one builds on before that other one" | when a bug builds on a feature, the feature goes first; in the prompt of `CollectIssues`, not checked |
| "one by one" against one lane per repository "all at once" | one by one within a repository |
| "the lane … merges with `expectedHeadSha`" against "**You** merge it" | the lane merges issue pull requests, the session the version pull request |
| "Run the gate on it like any other pull request", then leave a brand-new package's one open | gate first, then leave it open |
| "the session claims each issue": when | in `CollectIssues`, after the no-live-claim check, only for issues put in a lane |
| the decision with no finding to fix | merge directly; a non-critical fix is not reviewed again, but CI must be green on its new head, which is the one merged |
| "Name the risk the change carries" | a session step of its own, `Gate/NameRisk`, before the first review |
| a finding that newly grants authority | class d and never below the gate; its exact severity is the session's judgement |
| no pull request merged, or no version pull request | `nothingToRelease`, said in the table |
| every issue set aside | `HandOffSetAside`, then `resolved` |
| a repository that cannot be attached | its issues are set aside with that reason and their claims released; the others go on |
| does the run wait for the human's first publish, trusted publisher or publish re-run | no: they are commented and reported, and the run ends `waitingOnHuman` |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the standard's documents and `docs/projects.md` | `docs` | `fixtures/standard/`, written from what the source says of them |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `skillFolder` | `fixtures/skill/`, short, written the same way: the real ones were not given |
| issue tracker, pull requests, CI | `request`, the repositories | `fixtures/bin/gh` over `fixtures/.server/`; every check is green, and no publish ever fails |
| repositories | checkouts under `workspace` | bare repositories built by `fixtures/setup.sh` |
| npm | the versions of a release | `fixtures/bin/npm`: `npm view` only |

The stand-ins do not call these fakes. A few `gh` and `npm view` commands were tried by hand: view, clone, create, checks, diff, merge at the right and at a wrong head.

## Departures

- **No batch of seven.** "Split a lane of more than about seven issues into sequential batches": each issue has its own agent call instead, so no agent holds a whole lane; the release follows the last issue.
- **Other lanes' status is polled**, every 4 seconds, not seen as it changes: a table cannot watch a path computed from the lane.
- **"Everything else is finished"** is two looks 5 minutes apart at which every other lane has ended, is asking, or is held by a lower lane. In a run with one lane the human has only about 5 to 10 minutes to give a branch name.
- **The blocking pull request is looked up every 5 minutes**, by a small agent call, while the question is open.
- **CI, publish and npm waits are inside the agents' calls**, which wait with their own tools under time limits set above the waits.
- **A lost lane has no deadline.** A lane that neither ends nor fails (its host lost, the run not resumed) keeps the lanes above it waiting; a deadline would wrongly block a lane whose lower layer takes hours.
- **Two routes the source does not have:** a refused merge waits on the human (`notMerged`); a waiting issue with no open pull request does not block the lane (`laneFree`).
- **Stand-in rows keyed on the path's name**, since every scripted run starts from one request: the first publish of `@acme/app` (`smoke-FollowUp-waitingOnHuman`), and no repository attachable (`smoke-FollowUp-resolved`).

## Findings left

Open, from the Reviewer (all minor):

- **The 4-second look.** `CheckLanding` and `CheckReleaseOrder` look again every 4 seconds, about 900 steps per hour of waiting. The interval was 20 seconds until a scripted run failed: the check stops a run after 6 quiet seconds. The Reviewer points to a limit of 10,000 steps in the engine's workflows; whether and when a long wait reaches it was not measured. Before a real run, set both `after` intervals in `Lane` to 20 seconds or more, or confirm the limit on the host.
- **Parts never run**: listed under `## Untested`.
- **A lost lane**: under `## Departures`.
- **The rule findings below** would stop the skill's own `check.sh` before it runs any path.

Open, found by the Designer while writing, not fixed and not seen by the Reviewer:

- A pull request left waiting is watched only while the branch-name question is open. If the human gives another branch name, or declines, and merges that pull request later in the run, its issue still counts as waiting: the hand-off lists it, and a higher lane that needs it is `lowerBlocked`.

Contested, the 11 rule findings of the check:

| finding | reason |
| --- | --- |
| NO CASE `Lane/CheckLanding` `recheck` | a timer event, sent by the clock; it fired in the smoke run |
| NO CASE `Lane/Release/CheckReleaseOrder` `recheck` | the same kind of timer event |
| NO CASE `LaneWatch/LookAtLanes` `lookDue` | a timer event; never run |
| GAP `Lane/CheckLanding` (2 of 78) | no rule holding is the wait itself, until the needed change is released or blocked |
| GAP `Lane/Release/CheckReleaseOrder` (27 of 78) | the same wait, for the lower layers to settle |
| GAP `LaneWatch/LookAtLanes` (28 of 29) | the same wait, while other lanes are at work or quiet at one look only |
| GAP `Lane/TakeVerdict` (18 of 36) | malformed JSON in `verdict.json`, which the state writes itself, always whole |
| SET FAILS `Lane/TakeVerdict` `waitingOnHuman` | the same malformed JSON; an expression cannot catch a parse error |
| GAP `Lane/Release/TakeVersionVerdict` (18 of 36) | the same, for `version-verdict.json` |
| SET FAILS `Lane/Release/TakeVersionVerdict` `waitingOnHuman` | the same |
| SET FAILS `LaneWatch/CheckBlocker` `stillOpen` | malformed JSON in `others.json`, which `LookAtLanes` writes itself |

## Untested

**Never run, scripted or real** (covered by the route and rule checks only):

- the run where everything merges and nothing waits (`ReportToHuman` `resolved`): the check generates no path for it. The passing `resolved` path is the one where no repository can be attached;
- an issue left waiting and all that follows: `MarkWaiting`, `AskBranchName` and its loop, `LaneWatch`, `SettleMerged`, `MarkUnstarted`, and `Gate/HoldGate`;
- the other failures: CI not green, a refused merge, `lowerBlocked`, a 404 or a second failure of the publish job, versions npm does not serve, a failed agent or lane;
- the send-back of an agent whose output fails its check, and every bound: three passes, the checks' rounds;
- a run without a root ticket, and one with a Wayfinder ticket.

**Run with stand-ins only:** two lanes with three issues, a critical fix re-verified, a fail-open finding fixed before merging, a reproduction pass, a merge held until the lower layer released, a flaky publish re-run, a confirmed release, and a first publish left to the human.

**Not proved by any check here:**

- what real agents do with the prompts: the quality of fixes, reviews and judgements, and whether they keep to the rules that only prompts carry (order within a lane, flake handling, no empty commits, port 0, scratch clones, duplicate checks, never restarting a branch over an open pull request);
- agents' claims taken as evidence: the rules check that CI is reported green, a record's URL is given and an issue is reported closed, not that the outside systems say so;
- real GitHub, CI and npm, `add_repo`, trusted publishers, and the time the long waits take.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
x" is not valid JSON
routes: ok (FollowUp 27 pairs, 13 covering routes; Gate 25 pairs, 11 covering routes; Lane 93 pairs, 40 covering routes; LaneWatch 7 pairs, 3 covering routes)
cases: 11 finding(s) (40 table leaves, 29146 cases, 82 from cases.json)
paths-needed: 76 crossings, 76 no path checks
dataflow: ok (178 required reads checked on every route)
covering routes of FollowUp (13; 2 smoke paths):
  CollectIssues:collected → PrepareRepositories:prepared → StartLanes:briefed → RunLanes:allLanesDone → GatherResults:gathered → HandOff:revise → HandOff:handedOff → ReportToHuman:resolved
  CollectIssues:nothingToDo → HandOffSetAside:revise → HandOffSetAside:resolved
  CollectIssues:revise → CollectIssues:failed
  CollectIssues:collected → PrepareRepositories:revise → PrepareRepositories:failed
  CollectIssues:collected → PrepareRepositories:prepared → StartLanes:revise → StartLanes:failed
  CollectIssues:collected → PrepareRepositories:nothingToDo → HandOffSetAside:resolved
  CollectIssues:revise → CollectIssues:revise → CollectIssues:checkFailed
  CollectIssues:collected → PrepareRepositories:prepared → StartLanes:briefed → RunLanes:allLanesDone → GatherResults:gathered → HandOff:failed
  CollectIssues:collected → PrepareRepositories:revise → PrepareRepositories:revise → PrepareRepositories:checkFailed
  CollectIssues:collected → PrepareRepositories:prepared → StartLanes:revise → StartLanes:revise → StartLanes:checkFailed
  CollectIssues:nothingToDo → HandOffSetAside:revise → HandOffSetAside:revise → HandOffSetAside:checkFailed
  CollectIssues:collected → PrepareRepositories:prepared → StartLanes:briefed → RunLanes:allLanesDone → GatherResults:gathered → HandOff:handedOff → ReportToHuman:waitingOnHuman
  CollectIssues:collected → PrepareRepositories:prepared → StartLanes:briefed → RunLanes:allLanesDone → GatherResults:gathered → HandOff:revise → HandOff:revise → HandOff:checkFailed
rule cases (one per leaf and event):
  FollowUp/CollectIssues:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/CollectIssues:collected ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/CollectIssues:nothingToDo ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"$FIXTURES/workspace","docs":"$FIXTURES/standard","skillFolder":"$FIXTURES/skill","lanes":[],"layer":0,"s
  FollowUp/PrepareRepositories:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/PrepareRepositories:nothingToDo ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/PrepareRepositories:prepared ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/StartLanes:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/StartLanes:briefed ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/RunLanes:allLanesDone ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/GatherResults:gathered ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/HandOff:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/HandOff:handedOff ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/HandOffSetAside:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/HandOffSetAside:resolved ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/ReportToHuman:resolved ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  FollowUp/ReportToHuman:waitingOnHuman ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"request":"acme/platform#40","workspace":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s7-followup-skill/work/.home/smoke-FollowUp-resolved/wor
  Gate/OpenGate:opened ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/NameRisk:revise ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/NameRisk:riskNamed ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/ReviewPullRequest:revise ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"","checkout":"/w/app","branch":"session/followup","brief":"Test
  Gate/ReviewPullRequest:reviewed ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"","checkout":"/w/app","branch":"session/followup","brief":"Test
  Gate/JudgeFindings:revise ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"","checkout":"/w/app","branch":"session/followup","brief":"Test
  Gate/JudgeFindings:merge ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/JudgeFindings:mergeAfterFix ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/JudgeFindings:reverify ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/JudgeFindings:reproduce ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/JudgeFindings:waitingOnHuman ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/ApplyFix:revise ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"","checkout":"/w/app","branch":"session/followup","brief":"Test
  Gate/ApplyFix:fixedToMerge ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/ApplyFix:fixedToReverify ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/ApplyFix:ciNotGreen ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/PassGate:mergeDecided ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Gate/HoldGate:waitingOnHuman ← {"ciWaitMinutes":60,"maxPasses":3,"key":"acme-app-7","kind":"issue","repo":"acme/app","ticket":"acme/app#7","pullRequest":201,"headSha":"b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1b1","checkout":"/w/app","
  Lane/OpenLane:opened ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/NextIssue:issueLeft ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/NextIssue:noIssueLeft ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/FixIssue:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/FixIssue:handedBack ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/FixIssue:ciNotGreen ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/GatePullRequest:gateEnded ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/TakeVerdict:waitingOnHuman ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/TakeVerdict:mergeDecided ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/CheckLanding:clear ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/CheckLanding:lowerBlocked ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/MergePullRequest:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MergePullRequest:notMerged ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MergePullRequest:merged ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/MarkWaiting:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MarkWaiting:laneFree ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MarkWaiting:laneBlocked ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MarkWaiting:lastIssueWaiting ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/AskBranchName:branchGiven ← branch answered {"name":"x"}
  Lane/AskBranchName:declined ← branch declined
  Lane/AskBranchName:reask ← branch answered {"name":"  "}
  Lane/AskBranchName:unanswered ← branch answered {"name":"  "}
  Lane/AskBranchName:blockerMerged ← branch open
  Lane/SettleMerged:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/SettleMerged:settled ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/MarkUnstarted:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MarkUnstarted:marked ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/AnyMerged:nothingToRelease ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/AnyMerged:releaseDue ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/OpenVersionPullRequest:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/OpenVersionPullRequest:nothingToRelease ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/OpenVersionPullRequest:ciNotGreen ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/OpenVersionPullRequest:versionHandedBack ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/GateVersion:gateEnded ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/TakeVersionVerdict:waitingOnHuman ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/TakeVersionVerdict:mergeDecided ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/CheckFirstPublish:alreadyPublished ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/CheckFirstPublish:brandNew ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/CheckReleaseOrder:clear ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/CheckReleaseOrder:lowerBlocked ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/MergeVersion:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MergeVersion:notMerged ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/MergeVersion:versionMerged ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/AwaitPublish:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/AwaitPublish:published ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/AwaitPublish:flaked ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/AwaitPublish:publishFailed ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/AwaitPublish:notFound ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/RerunPublish:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/RerunPublish:rerun ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/ConfirmVersions:served ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/ConfirmVersions:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/ConfirmVersions:notServed ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/CommentWaiting:revise ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  Lane/CommentWaiting:commented ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":1,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","lay
  Lane/CloseLane:laneDone ← {"ciWaitMinutes":60,"npmWaitMinutes":10,"maxPasses":3,"repo":"acme/app","slug":"acme-app","layer":0,"lanes":[{"repo":"acme/core","layer":0,"issues":[{"ref":"acme/core#12","title":"Revoked tokens stay 
  LaneWatch/LookAtLanes:everyoneElseDone ← {"slug":"acme-app","repo":"acme/app","pullRequest":201,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}],"quietBefore":true}
  LaneWatch/CheckBlocker:revise ← {"slug":"acme-app","repo":"acme/app","pullRequest":201,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}],"request":"acme/platform#40","workspa
  LaneWatch/CheckBlocker:blockerMerged ← {"slug":"acme-app","repo":"acme/app","pullRequest":201,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}],"request":"acme/platform#40","workspa
  LaneWatch/CheckBlocker:stillOpen ← {"slug":"acme-app","repo":"acme/app","pullRequest":201,"lanes":[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}],"request":"acme/platform#40","workspa
smoke: 2 path(s) generated: smoke-FollowUp-resolved, smoke-FollowUp-waitingOnHuman
  NEEDED      FollowUp: var asideList (CollectIssues, PrepareRepositories → PrepareRepositories, HandOff, HandOffSetAside): no path checks it where it is used
  NEEDED      FollowUp: var rootTicket (CollectIssues → HandOff, HandOffSetAside): no path checks it where it is used
  NEEDED      FollowUp: var wayfinder (CollectIssues → HandOff): no path checks it where it is used
  NEEDED      FollowUp: var lanes (CollectIssues → PrepareRepositories, StartLanes, RunLanes): no path checks it where it is used
  NEEDED      FollowUp: var repositories (PrepareRepositories → StartLanes, RunLanes): no path checks it where it is used
  NEEDED      FollowUp: var running (StartLanes → RunLanes, GatherResults): no path checks it where it is used
  NEEDED      FollowUp: var laneNotes (StartLanes → RunLanes): no path checks it where it is used
  NEEDED      FollowUp: var waiting (GatherResults → HandOff, ReportToHuman): no path checks it where it is used
  NEEDED      FollowUp: file lane-brief.md (StartLanes → RunLanes): no path checks it where it is used
  NEEDED      FollowUp: file results.json (GatherResults → HandOff): no path checks it where it is used
  NEEDED      FollowUp: file report.md (HandOff, HandOffSetAside → ReportToHuman): no path checks it where it is used
  NEEDED      FollowUp: parameter repo of Lane (RunLanes → Lane/NextIssue, Lane/GatePullRequest, Lane/CheckLanding, Lane/AskBranchName, Lane/MarkUnstarted, Lane/AnyMerged, Lane/GateVersion, Lane/CheckReleaseOrder, Lane/CloseLane): no path checks it where it is used
PASS       smoke-FollowUp-resolved (resolved)
PASS       smoke-FollowUp-waitingOnHuman (waitingOnHuman)
mapping: ok
hard: 0
advisory: 11
  RULE/GAP: RULE  GAP         Lane/TakeVerdict: 18 of 36 cases match no rule with every form answered and no re-ask, e.g. filed=[]; verdict.json
  RULE/SET: RULE  SET FAILS   Lane/TakeVerdict: waitingOnHuman: its when holds but its set or reason fails in 18 cases, e.g. filed=[]; verdict.json: Expected property name or '}' in JSON at position 2 (line 2 column 1)
  RULE/NO: RULE  NO CASE     Lane/CheckLanding: recheck: no rule of the table sends it (the chart routes it)
  RULE/GAP: RULE  GAP         Lane/CheckLanding: 2 of 78 cases match no rule with every form answered and no re-ask, e.g. needs=["acme/core#12"]; lanes=[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}]; layer=1; landing.json
  RULE/GAP: RULE  GAP         Lane/Release/TakeVersionVerdict: 18 of 36 cases match no rule with every form answered and no re-ask, e.g. filed=[]; version-verdict.json
  RULE/SET: RULE  SET FAILS   Lane/Release/TakeVersionVerdict: waitingOnHuman: its when holds but its set or reason fails in 18 cases, e.g. filed=[]; version-verdict.json: Expected property name or '}' in JSON at position 2 (line 2 column 1)
  RULE/NO: RULE  NO CASE     Lane/Release/CheckReleaseOrder: recheck: no rule of the table sends it (the chart routes it)
  RULE/GAP: RULE  GAP         Lane/Release/CheckReleaseOrder: 27 of 78 cases match no rule with every form answered and no re-ask, e.g. versionNeeds=[]; lanes=[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}]; layer=1; order.json
  RULE/NO: RULE  NO CASE     LaneWatch/LookAtLanes: lookDue: no rule of the table sends it (the chart routes it)
  RULE/GAP: RULE  GAP         LaneWatch/LookAtLanes: 28 of 29 cases match no rule with every form answered and no re-ask, e.g. quietBefore=absent; lanes=[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}]; slug="acme-app"; others.json
  RULE/SET: RULE  SET FAILS   LaneWatch/CheckBlocker: stillOpen: its when holds but its set or reason fails in 6 cases, e.g. blockerState="OPEN"; lanes=[{"repo":"acme/core","slug":"acme-core","layer":0},{"repo":"acme/app","slug":"acme-app","layer":1}]; slug="acme-app"; others.json: Unexpected token 'x', "[
```

## Sequence

`cli sequence processes`:

```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  participant Shared as Run's shared data
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  actor Person
  participant LaneWatch as LaneWatch
  participant LaneWatch_agent as LaneWatch agent
  FollowUp->>FollowUp_agent: CollectIssues (docs, request)
  FollowUp_agent-->>FollowUp: CollectIssues_rounds, asideList, claimed, lanes, rootTicket, setAside, wayfinder
  FollowUp->>FollowUp_agent: PrepareRepositories (asideList, docs, lanes, workspace)
  FollowUp_agent-->>FollowUp: PrepareRepositories_rounds, asideList, repositories, unattached
  FollowUp->>FollowUp_agent: HandOffSetAside (report.md, asideList, docs, rootTicket)
  FollowUp_agent-->>FollowUp: report.md, HandOffSetAside_rounds, asideCheckpointUrl
  FollowUp->>FollowUp_agent: StartLanes (lane-brief.md, lanes, repositories, skillFolder)
  FollowUp_agent-->>FollowUp: lane-brief.md, StartLanes_rounds, laneNotes, running
  loop each item of vars.running
    FollowUp->>+Lane: RunLanes spawns Lane (repo, slug, layer, lanes, issues, notes, brief, checkout, sessionBranch, deferredBugs, releaseMechanics, firstPublish, docs, skillFolder, ciWaitMinutes, npmWaitMinutes, maxPasses)
      Lane->>Shared: NextIssue writes lanes/*.json
      Lane->>Lane_agent: FixIssue (branch, brief, checkout, ciWaitMinutes, deferredBugs, docs, filed, issue, issueRef, lastPullRequest, notes, repo)
      Lane_agent-->>Lane: FixIssue_rounds, ci, filed, fixFiled, fixProblem, headSha, needs, pullRequest, tests, ticket, waitingReason
      Note over Lane: Release
      Lane->>Shared: AnyMerged writes lanes/*.json
      Lane->>Lane_agent: OpenVersionPullRequest (brief, checkout, ciWaitMinutes, firstPublish, releaseMechanics, repo, results)
      Lane_agent-->>Lane: OpenVersionPullRequest_rounds, release, releaseDetail, releaseKind, versionCi, versionNeeds, versionProblem, versionPull, versionSha, versions
      loop each item of [{"key": dyn(params.slug + "-version")}]
        Lane->>+Gate: GateVersion spawns Gate (key, kind, repo, ticket, pullRequest, headSha, checkout, branch, brief, note, docs, skillFolder, ciWaitMinutes, maxPasses)
          Gate->>Gate_agent: NameRisk (docs, headSha, note, pullRequest, repo, ticket)
          Gate_agent-->>Gate: NameRisk_rounds, riskNote, risks
          Gate->>Gate_agent: ReviewPullRequest (docs, headSha, lastReviewed, mode, pass, pullRequest, records, repo, reproduceAsk, riskNote, risks, skillFolder, ticket)
          Gate_agent-->>Gate: ReviewPullRequest_rounds, reviewText, reviewedPass, reviewedSha
          Gate->>Shared: HoldGate writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (docs, filed, headSha, maxPasses, pass, pullRequest, records, repo, reviewText, risks, ticket)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, findings, gateLine, judgeFiled, judgedPass, lastReviewed, mode, openProblem, pass, problem, productionPath, recordRow, records, reproduceAsk
          Gate->>Shared: PassGate writes gates/*.json
          Gate->>Gate_agent: ApplyFix (branch, brief, checkout, ciWaitMinutes, decision, docs, filed, findings, fixedFindings, gateLine, headSha, pass, pullRequest, recordRow, repo, ticket)
          Gate_agent-->>Gate: ApplyFix_rounds, applyFiled, applyProblem, filed, fixCi, fixedFindings, fixedSha, headSha, mode, pass, problem
          Note over Gate: again: NameRisk —checkFailed→ HoldGate
          Note over Gate: again: ReviewPullRequest —failed→ HoldGate
          Note over Gate: again: ReviewPullRequest —checkFailed→ HoldGate
          Note over Gate: again: JudgeFindings —reverify→ ApplyFix
          Note over Gate: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over Gate: again: JudgeFindings —waitingOnHuman→ HoldGate
          Note over Gate: again: JudgeFindings —failed→ HoldGate
          Note over Gate: again: JudgeFindings —checkFailed→ HoldGate
          Note over Gate: again: ApplyFix —fixedToMerge→ PassGate
          Note over Gate: again: ApplyFix —fixedToReverify→ ReviewPullRequest
          Note over Gate: again: ApplyFix —ciNotGreen→ HoldGate
          Note over Gate: again: ApplyFix —failed→ HoldGate
          Note over Gate: again: ApplyFix —checkFailed→ HoldGate
        Gate-->>-Lane: mergeDecided | waitingOnHuman (GateVersion joins)
      end
      Lane->>Lane_agent: CommentWaiting (heldPackages, releaseDetail, releaseKind, releaseMechanics, repo, versionPull, versions)
      Lane_agent-->>Lane: CommentWaiting_rounds, release, releaseSteps, waitingComment
      Shared-->>Lane: TakeVersionVerdict reads gates/*-version.json
      Shared-->>Lane: CheckReleaseOrder reads lanes/*.json
      Lane->>Shared: CheckReleaseOrder writes lanes/*.json
      Lane->>Lane_agent: MergeVersion (version-verdict.json, repo, versionPull)
      Lane_agent-->>Lane: MergeVersion_rounds, mergeCommit, mergeProblem, releaseDetail, releaseKind
      Lane->>Lane_agent: AwaitPublish (ciWaitMinutes, mergeCommit, releaseMechanics, repo, reruns, versions)
      Lane_agent-->>Lane: AwaitPublish_rounds, heldPackages, publishError, publishJob, publishRun, releaseDetail, releaseKind
      Lane->>Lane_agent: ConfirmVersions (npmWaitMinutes, versions)
      Lane_agent-->>Lane: ConfirmVersions_rounds, missing, release, releaseDetail, releaseKind, releaseSteps, servedVersions
      Lane->>Lane_agent: RerunPublish (filed, mergeCommit, repo, reruns)
      Lane_agent-->>Lane: RerunPublish_rounds, filed, flakeIssue, reruns
      Note over Lane: again: OpenVersionPullRequest —failed→ CommentWaiting
      Note over Lane: again: OpenVersionPullRequest —checkFailed→ CommentWaiting
      Note over Lane: again: GateVersion —childFailed→ TakeVersionVerdict
      Note over Lane: again: TakeVersionVerdict —waitingOnHuman→ CommentWaiting
      Note over Lane: again: CheckFirstPublish —brandNew→ CommentWaiting
      Note over Lane: again: CheckReleaseOrder —lowerBlocked→ CommentWaiting
      Note over Lane: again: MergeVersion —notMerged→ CommentWaiting
      Note over Lane: again: MergeVersion —failed→ CommentWaiting
      Note over Lane: again: MergeVersion —checkFailed→ CommentWaiting
      Note over Lane: again: AwaitPublish —notFound→ CommentWaiting
      Note over Lane: again: AwaitPublish —publishFailed→ CommentWaiting
      Note over Lane: again: AwaitPublish —failed→ CommentWaiting
      Note over Lane: again: AwaitPublish —checkFailed→ CommentWaiting
      Note over Lane: again: ConfirmVersions —notServed→ CommentWaiting
      Note over Lane: again: ConfirmVersions —failed→ CommentWaiting
      Note over Lane: again: ConfirmVersions —checkFailed→ CommentWaiting
      Note over Lane: again: RerunPublish —rerun→ AwaitPublish
      Note over Lane: again: RerunPublish —failed→ CommentWaiting
      Note over Lane: again: RerunPublish —checkFailed→ CommentWaiting
      Lane->>Shared: CloseLane writes lanes/*.json
      loop each item of [{"key": dyn(slug(vars.issueRef))}]
        Lane->>+Gate: GatePullRequest spawns Gate (key, kind, repo, ticket, pullRequest, headSha, checkout, branch, brief, note, docs, skillFolder, ciWaitMinutes, maxPasses)
          Gate->>Gate_agent: NameRisk (docs, headSha, note, pullRequest, repo, ticket)
          Gate_agent-->>Gate: NameRisk_rounds, riskNote, risks
          Gate->>Gate_agent: ReviewPullRequest (docs, headSha, lastReviewed, mode, pass, pullRequest, records, repo, reproduceAsk, riskNote, risks, skillFolder, ticket)
          Gate_agent-->>Gate: ReviewPullRequest_rounds, reviewText, reviewedPass, reviewedSha
          Gate->>Shared: HoldGate writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (docs, filed, headSha, maxPasses, pass, pullRequest, records, repo, reviewText, risks, ticket)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, findings, gateLine, judgeFiled, judgedPass, lastReviewed, mode, openProblem, pass, problem, productionPath, recordRow, records, reproduceAsk
          Gate->>Shared: PassGate writes gates/*.json
          Gate->>Gate_agent: ApplyFix (branch, brief, checkout, ciWaitMinutes, decision, docs, filed, findings, fixedFindings, gateLine, headSha, pass, pullRequest, recordRow, repo, ticket)
          Gate_agent-->>Gate: ApplyFix_rounds, applyFiled, applyProblem, filed, fixCi, fixedFindings, fixedSha, headSha, mode, pass, problem
          Note over Gate: again: NameRisk —checkFailed→ HoldGate
          Note over Gate: again: ReviewPullRequest —failed→ HoldGate
          Note over Gate: again: ReviewPullRequest —checkFailed→ HoldGate
          Note over Gate: again: JudgeFindings —reverify→ ApplyFix
          Note over Gate: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over Gate: again: JudgeFindings —waitingOnHuman→ HoldGate
          Note over Gate: again: JudgeFindings —failed→ HoldGate
          Note over Gate: again: JudgeFindings —checkFailed→ HoldGate
          Note over Gate: again: ApplyFix —fixedToMerge→ PassGate
          Note over Gate: again: ApplyFix —fixedToReverify→ ReviewPullRequest
          Note over Gate: again: ApplyFix —ciNotGreen→ HoldGate
          Note over Gate: again: ApplyFix —failed→ HoldGate
          Note over Gate: again: ApplyFix —checkFailed→ HoldGate
        Gate-->>-Lane: mergeDecided | waitingOnHuman (GatePullRequest joins)
      end
      Lane->>Lane_agent: MarkWaiting (issueRef, pullRequest, repo, results, waitingReason)
      Lane_agent-->>Lane: MarkWaiting_rounds, blocker, leftOpen, results, waitingRef, waitingSteps
      Shared-->>Lane: TakeVerdict reads gates/*.json
      Lane->>Person: AskBranchName: asks branch
      Person-->>Lane: answers branch
      Lane->>Shared: AskBranchName writes lanes/*.json
      loop each item of [{"slug": dyn(params.slug)}]
        Lane->>+LaneWatch: AskBranchName spawns LaneWatch (slug, repo, pullRequest, lanes)
          Shared-->>LaneWatch: LookAtLanes reads lanes/*.json
          LaneWatch->>LaneWatch_agent: CheckBlocker (others.json, pullRequest, repo)
          LaneWatch_agent-->>LaneWatch: CheckBlocker_rounds, blockerState, quietBefore
          Note over LaneWatch: again: CheckBlocker —stillOpen→ LookAtLanes
          Note over LaneWatch: again: CheckBlocker —checkFailed→ LookAtLanes
          Note over LaneWatch: again: CheckBlocker —failed→ LookAtLanes
        LaneWatch-->>-Lane: everyoneElseDone | blockerMerged (AskBranchName joins)
      end
      Shared-->>Lane: CheckLanding reads lanes/*.json
      Lane->>Shared: CheckLanding writes lanes/*.json
      Lane->>Lane_agent: SettleMerged (blocker, docs, issueRef, repo)
      Lane_agent-->>Lane: SettleMerged_rounds, lastPullRequest, settledHead, settledIssue
      Lane->>Lane_agent: MarkUnstarted (blocker, issues, repo, results)
      Lane_agent-->>Lane: MarkUnstarted_rounds, markedRefs, results
      Lane->>Lane_agent: MergePullRequest (verdict.json, issueRef, pullRequest, repo, results)
      Lane_agent-->>Lane: MergePullRequest_rounds, closedIssue, lastPullRequest, mergedAs, recordUrl, refusal, results, waitingReason
      Note over Lane: again: FixIssue —failed→ MarkWaiting
      Note over Lane: again: FixIssue —checkFailed→ MarkWaiting
      Note over Lane: again: Release —served→ CloseLane
      Note over Lane: again: Release —nothingToRelease→ CloseLane
      Note over Lane: again: Release —commented→ CloseLane
      Note over Lane: again: Release —failed→ CloseLane
      Note over Lane: again: Release —checkFailed→ CloseLane
      Note over Lane: again: GatePullRequest —childFailed→ TakeVerdict
      Note over Lane: again: GatePullRequest —failed→ CloseLane
      Note over Lane: again: MarkWaiting —laneFree→ NextIssue
      Note over Lane: again: MarkWaiting —lastIssueWaiting→ Release
      Note over Lane: again: MarkWaiting —failed→ Release
      Note over Lane: again: MarkWaiting —checkFailed→ Release
      Note over Lane: again: TakeVerdict —waitingOnHuman→ MarkWaiting
      Note over Lane: again: TakeVerdict —failed→ CloseLane
      Note over Lane: again: AskBranchName —branchGiven→ NextIssue
      Note over Lane: again: AskBranchName —unanswered→ MarkUnstarted
      Note over Lane: again: AskBranchName —childFailed→ MarkUnstarted
      Note over Lane: again: AskBranchName —failed→ CloseLane
      Note over Lane: again: CheckLanding —lowerBlocked→ MarkWaiting
      Note over Lane: again: CheckLanding —failed→ CloseLane
      Note over Lane: again: SettleMerged —settled→ NextIssue
      Note over Lane: again: SettleMerged —failed→ NextIssue
      Note over Lane: again: SettleMerged —checkFailed→ NextIssue
      Note over Lane: again: MarkUnstarted —marked→ Release
      Note over Lane: again: MarkUnstarted —failed→ Release
      Note over Lane: again: MarkUnstarted —checkFailed→ Release
      Note over Lane: again: MergePullRequest —merged→ NextIssue
      Note over Lane: again: MergePullRequest —notMerged→ MarkWaiting
      Note over Lane: again: MergePullRequest —failed→ MarkWaiting
      Note over Lane: again: MergePullRequest —checkFailed→ MarkWaiting
    Lane-->>-FollowUp: laneDone (RunLanes joins)
  end
  Shared-->>FollowUp: GatherResults reads lanes/*.json
  FollowUp->>FollowUp_agent: HandOff (report.md, results.json, asideList, docs, rootTicket, waiting, wayfinder)
  FollowUp_agent-->>FollowUp: report.md, HandOff_rounds, checkpointUrl, label, notePath
  Note over FollowUp: again: PrepareRepositories —nothingToDo→ HandOffSetAside
  Note over FollowUp: again: RunLanes —childFailed→ GatherResults
```

## Review

Verdict: `accepted`.

- **design** Lane CheckLanding and CheckReleaseOrder now poll every 4 s instead of 20 s, so that the scripted check, which stops after 6 quiet seconds, does not stop the run. That is about 900 rechecks per hour of waiting, and a higher lane can wait for hours. The workflows engine has a step limit of 10,000 (fsm.process/src/workflows/rules.ts); how soon a long wait reaches it was not measured. Fix: Before a real run, lengthen the `after` interval (20 s or more) or confirm the step limit on the host, and keep the short interval for scripted runs only. (minor)
- **design** No run exercises part of the source. The all-merged end (ReportToHuman:resolved) has no smoke path, and neither does the branch-name question with its loop: MarkWaiting, AskBranchName, LaneWatch, SettleMerged, MarkUnstarted. They are covered by routes and rule cases only, which the contest states fairly for `resolved` (the check generates no path for it). Fix: Name these in RESULT.md as not run. (minor)
- **design** A lane that neither ends nor fails (host lost) leaves the lanes above it waiting with no deadline. The contest is fair, and MAPPING.md names it in its departures. Fix: Carry the departure into RESULT.md. (minor)
- **design** The 11 remaining RULE lines are fairly contested: timer events, waits where no rule holds, and malformed JSON in files the states write themselves. An evaluator's check.sh that stops on any RULE line would still stop before running paths. Fix: List them with their reasons in RESULT.md. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 11 advisory finding(s).
