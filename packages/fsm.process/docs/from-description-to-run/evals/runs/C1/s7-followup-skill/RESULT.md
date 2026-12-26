# RESULT: Follow-up

The source, the agent skill `followup`, is now a library of three processes, all in events tables with no trigger or handler code. The Reviewer accepted it with one minor finding left open. The check script ran five times (four while building, one after the send-back), each including `validate --strict`; the last has no hard finding and 18 advisory ones, explained below. No run used a real agent.

## Processes

| process | purpose | spawns |
| --- | --- | --- |
| `Followup` | the whole run: collect and order the issues, prepare the repositories, start the lanes, hand off, report. Ends: `resolved`, `waitingOnHuman`; `failed` or `checkFailed` before any lane started | `Repository`, one per repository, all at once |
| `Repository` | one repository's lane, its issues strictly in sequence, then its release in its turn. Ends, by how the release went: `released`, `nothingToRelease`, `waitingOnHuman` | `PullRequest`, for each issue's pull request and for the version pull request |
| `PullRequest` | the merge gate. Ends: `merged` (an issue's), `passed` (a version's: record posted, not merged yet), `waitingOnHuman` | none |

States:

- `Followup` (12): `CollectIssues`, `PrepareRepositories`, `StartLanes`, `RunRepositories`, `GatherResults`, `CheckpointRoot`, `DecideNote`, `WriteNote`, `PublishNote`, `CheckWaiting`, `MarkRootTicket`, `ReportToHuman`.
- `Repository` (26), lane: `OpenLane`, `PickNextIssue`, `ClaimIssue`, `FixIssue`, `WaitForLowerRelease`, `RunIssueGate`, `RecordIssueGate`, `MarkIssueWaiting`, `RecordIssueWaiting`, `AskBranchName`, `MarkRestWaiting`; release: `CheckRelease`, `WaitForReleaseTurn`, `PrepareVersion`, `RunVersionGate`, `RecordVersionGate`, `CheckReleaseHolds`, `AskFirstPublish`, `HoldRelease`, `MergeVersion`, `WaitForPublish`, `RerunPublishJob`, `ConfirmVersions`, `AskTrustedPublisher`, `MarkReleaseWaiting`, `CloseRepository`.
- `PullRequest` (13): `OpenGate`, `WaitForCi`, `RepairCi`, `RerunFailedJobs`, `NameRisk`, `ReviewPullRequest`, `JudgeFindings`, `FixFindings`, `RouteByKind`, `PostRecord`, `MergePullRequest`, `MarkWaiting`, `HandBack`.

## Owner answers

| id | answer that held | honoured by |
| --- | --- | --- |
| q1 | lanes fix, gate and merge in parallel; repositories release one at a time, lower layers first; a pull request needing a lower layer's unreleased change waits for that release | `Followup/RunRepositories`; `Repository/WaitForReleaseTurn`; `FixIssue` `needsLowerRelease` to `WaitForLowerRelease` |
| q2 | only dependents of a blocked release wait, their version pull request open and naming that release; the others release | `Repository/CheckReleaseHolds` `dependsOnBlocked` to `HoldRelease`, whose rule checks that each blocked repository is named |
| q3 | three reviews in total, the first included; a critical finding still open then waits on the human | `PullRequest/JudgeFindings`: `reverify` only while `pass` is below 3 |
| q4 | no deadline for the branch name; only that lane is held up; on a decline its remaining issues wait on the human, naming the blocking pull request | `Repository/AskBranchName`, `MarkRestWaiting`, `CloseRepository`; `WaitForReleaseTurn` passes over a stalled repository unless this one depends on it |
| q5 | whatever merged is released, also after a stopped lane; nothing merged or releasable means no release | `Repository/CheckRelease`, `PrepareVersion` `nothingReleasable` |
| q6 | 60 minutes per CI wait, three attempts in total, then waiting on human with the failing job and what was tried; a flake re-runs only the failed jobs and is filed | `PullRequest/WaitForCi` (`expired`, `attemptsSpent`), `RepairCi`, `RerunFailedJobs`, `MarkWaiting` |
| q7 | 60 minutes for the publish job, one re-run of a flake, five npm checks one minute apart, then waiting on human, never reported as released; the 404 cases keep their own steps | `Repository/WaitForPublish`, `RerunPublishJob`, `ConfirmVersions`, `MarkReleaseWaiting`, `AskTrustedPublisher` |
| q8 | without a root ticket, skip its comments and label and create none; the report carries the table and the waiting list | `Followup/GatherResults` `noRootTicket`, `CheckWaiting`, `PublishNote`, `ReportToHuman` |

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| the lane "merges with `expectedHeadSha`", but "**You** merge it" for the version pull request | the specific one wins: the lane merges issues' pull requests, the session the version one |
| "Run the gate on it … Then", but leave a brand-new package's pull request open | the gate runs and its record is posted first; then the first publish is asked and the pull request stays open, whole, even when only one of its packages is new |
| each issue ends merged or waiting on human, "or is set aside with a stated reason" | a set-aside issue is a third ending: in the report with its reason, not on the waiting list |
| "the session claims each issue", no moment given | when the issue's turn comes; one claimed by somebody else meanwhile is set aside |
| "about seven issues" | at most `batchSize` per batch, 7 by default |
| merge "after a fix", with nothing to fix | merged at once |
| CI after a fix | every new head waits for CI again; only a critical fix is reviewed again |
| CI red after a "merge after a fix" verdict | repaired, then merged on green CI without another review (assumed) |
| "three attempts" (q6) | three repairs or re-runs together per pull request; a merge refused because the head moved also counts (assumed) |
| the version pull request's head moves before its merge | back through the gate; the third time it waits on the human (assumed) |
| the reproduction still proves nothing | asked once per pass; the unproven fix is then a critical finding |
| every issue set aside, or none named | no lane; checkpoint if there is a root ticket, report, end `resolved` |
| the branch is blocked by the lane's last issue | nobody is asked for a name: nothing is left to start |
| who names the risk of a change | the session, in a step of its own (`NameRisk`), before each new review pass |

## Outside resources

| resource | reached through | fake |
| --- | --- | --- |
| code host, tracker, CI | `gh`, on the repositories the issues name | `fixtures/bin/gh`, its state in `fixtures/.server/`; the repositories built by `fixtures/setup.sh` |
| npm registry | `npm view` | `fixtures/bin/npm` |
| `add_repo` in the cloud | `inCloud` | `fixtures/bin/add_repo` |
| `docs/process/*.md`, `docs/agents/issue-tracker.md`, `docs/projects.md` | `projectRoot` | `fixtures/workspace/docs/`, short texts written from what the source says of them |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md`, linked by the source but not supplied | `laneBriefTemplate`, `reviewerBrief` | `fixtures/workspace/`, short versions; put the real ones in their place |

The fake `gh` always reports green checks, and has no `gh run rerun`, publish job or `npm trust`.

## Departures

- **A lane is not one long agent session.** It is the child `Repository`; each step is a fresh agent call given the brief, the issue and the branch.
- **Waits on another repository are polled.** A table cannot watch a file whose name it computes, so `WaitForLowerRelease` and `WaitForReleaseTurn` look again every minute.
- **Those two waits have no limit of their own.** If a repository's child breaks off, `childFailed` ends `RunRepositories`, which cancels the children still running; `GatherResults` lists their unfinished work as waiting on human.
- **The waiting list is numbered by Markdown:** every item starts with `1.`, so the raw text does not count up.

## Findings left

From the Reviewer:

- Minor, no fix required: code from `RepairCi` after `mergeAfterFix` merges without another review, under a record written for an earlier head. Kept as assumed. To have it reviewed, let `RepairCi` set `afterCi` to `review`.

From the check, 18 advisory findings:

- **`smoke-Followup-waitingOnHuman` FAIL.** The run reaches the expected end, but the generated route is impossible: it sets every issue aside, so nothing could wait on a human, and needs a root ticket its parameters leave empty. The stand-ins take a real route: one issue merged and released, one waiting.
- **`NO CASE` for `recheck`** in `WaitForLowerRelease` and `WaitForReleaseTurn`: a timer sends it, not a rule.
- **`GAP` in the same two states:** no rule holding is the wait itself.
- **`SET FAILS` in `WaitForLowerRelease`:** the generated file says `released` without its versions; `CloseRepository`, the only writer, always writes them.
- **`GAP` and `SET FAILS` in `RecordIssueGate`, `RecordVersionGate`, `RecordIssueWaiting` and `Followup/GatherResults`:** the generated data lacks fields that its writer or schema always gives. The hand cases with real shapes pass.
- **`SET FAILS` in `FixIssue` and `RerunPublishJob`:** the generated case lacks `filed`, which `OpenLane` always sets.

## Untested

- **Real agents.** Step 5b was not done: every run used stand-ins, so the prompts, and what an agent does with them, are unproven.
- **Real outside systems,** and the fakes under an agent. Only `gh issue view`, `npm view`, `add_repo` and `setup.sh` were tried by hand.
- **Coordination between repositories** is in no smoke path. Two scripted trials with three repositories, in a scratch copy with the waits cut to 3 seconds, ended with a correct report. They covered the release order, a lower release both released and blocked, a branch name given and declined, a first publish, and versions npm did not serve. They ran before `PostRecord` was added and are not kept in the work folder.
- **Routes proved only statically or by rule cases:** re-verification passes, reproduction, flakes, moved heads, the publish job's 404, failure and time-outs, `HoldRelease`, a Wayfinder ticket without a label by a real agent, and a child that breaks off (`childFailed`).
- **What an agent reports but no rule can see:** that a comment, merge or label really exists, that the test failed before the fix, that the reviewer used its own clone, and that ports and processes were respected.
- **Data crossings:** the check lists 82 values passed between states that no path asserts; the data-flow layer proves only that each is written before it is read.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok

>    1 | join((vars.setAside.map(s, "- " + s.ref + ": " + s.reason) + parse(files["results.json"]).map

>    1 | has(outputs.filedIssues) ? vars.filed + outputs.filedIssues.filter(f, !(f in vars.filed)) :

>    1 | vars.neededRepository + ": " + join(parse(files["needed-release.json"]).release.versions,

>    1 | vars.results + [{"ref": dyn(vars.issue.ref), "pullRequest": dyn(parse(files["gate.json"]).pul

>    1 | vars.results + [{"ref": dyn(vars.issue.ref), "pullRequest": dyn(parse(files["gate.json"]).pul

>    1 | vars.results + [has(vars.issueWaiting) && vars.issueWaiting.issue == vars.issue.ref ? {"ref

>    1 | parse(files["version-gate.json"]).headSha
                                           ^

>    1 | {"why": dyn(parse(files["version-gate.json"]).why), "url": dyn(parse(files["version-gate.json

>    1 | has(outputs.filedIssues) ? vars.filed + outputs.filedIssues.filter(f, !(f in vars.filed)) :
routes: ok (Followup 42 pairs, 17 covering routes; PullRequest 58 pairs, 26 covering routes; Repository 92 pairs, 36 covering routes)
cases: 17 finding(s) (51 table leaves, 36445 cases, 124 from cases.json)
paths-needed: 82 crossings, 82 no path checks
dataflow: ok (258 required reads checked on every route)
smoke: 3 path(s) generated: smoke-Followup-waitingOnHuman, smoke-Followup-checkFailed, smoke-Followup-resolved
  NEEDED      Followup: var lanes (CollectIssues, StartLanes → RunRepositories, GatherResults): no path checks it where it is used
  NEEDED      Followup: var repositories (CollectIssues → PrepareRepositories, StartLanes): no path checks it where it is used
  NEEDED      Followup: var setAside (CollectIssues → GatherResults): no path checks it where it is used
  NEEDED      Followup: var rootTicketKind (CollectIssues → MarkRootTicket, ReportToHuman): no path checks it where it is used
  NEEDED      Followup: var prepared (PrepareRepositories → StartLanes): no path checks it where it is used
  NEEDED      Followup: var issueTable (GatherResults → CheckpointRoot, DecideNote, WriteNote, ReportToHuman): no path checks it where it is used
  NEEDED      Followup: var waitingList (GatherResults → CheckpointRoot, DecideNote, WriteNote, CheckWaiting, MarkRootTicket, ReportToHuman): no path checks it where it is used
  NEEDED      Followup: var fixedList (GatherResults → DecideNote, WriteNote, ReportToHuman): no path checks it where it is used
  NEEDED      Followup: var filedList (GatherResults → DecideNote, WriteNote, ReportToHuman): no path checks it where it is used
  NEEDED      Followup: var setAsideList (GatherResults → CheckpointRoot, DecideNote, ReportToHuman): no path checks it where it is used
  NEEDED      Followup: var checkpointUrl (CheckpointRoot → ReportToHuman): no path checks it where it is used
  NEEDED      Followup: var noteReason (DecideNote → WriteNote, ReportToHuman): no path checks it where it is used
PASS       smoke-Followup-checkFailed (checkFailed)
PASS       smoke-Followup-resolved (resolved)
FAIL       smoke-Followup-waitingOnHuman (route CollectIssues:nothingToDo: not found;route GatherResults:gathered: not found;route CheckpointRoot:revise: not found)
mapping: ok
hard: 0
advisory: 18
  RULE/GAP: RULE  GAP         Followup/GatherResults: 39 of 80 cases match no rule with every form answered and no re-ask, e.g. setAside=["x"]; rootTicket=""; results.json
  RULE/SET: RULE  SET FAILS   Followup/GatherResults: noRootTicket: its when holds but its set or reason fails in 39 cases, e.g. setAside=["x"]; rootTicket=""; results.json: No such key: ref
  RULE/SET: RULE  SET FAILS   Repository/FixIssue: pullRequestReady: its when holds but its set or reason fails in 3 cases, e.g. event="pullRequestReady"; change.issue="x"; issue.ref="x"; change.pullRequest="acme/server#21"; change.headSha="a1b2c3"; change.failingTestFirst="rejects a request without a token: got 200, expected 401"; lastMerged=absent; change.branchSta: No such key: filed
  RULE/NO: RULE  NO CASE     Repository/WaitForLowerRelease: recheck: no rule of the table sends it (the chart routes it)
  RULE/GAP: RULE  GAP         Repository/WaitForLowerRelease: 40 of 42 cases match no rule with every form answered and no re-ask, e.g. neededRepository=""; needed-release.json
  RULE/SET: RULE  SET FAILS   Repository/WaitForLowerRelease: lowerReleased: its when holds but its set or reason fails in 27 cases, e.g. neededRepository=""; needed-release.json: No such key: release
  RULE/GAP: RULE  GAP         Repository/RecordIssueGate: 168 of 170 cases match no rule with every form answered and no re-ask, e.g. results=""; issue.ref=absent; position=0; fixed=[]; filed=[]; blockers=""; branch=""; pullRequest=""; gate.json
  RULE/SET: RULE  SET FAILS   Repository/RecordIssueGate: merged: its when holds but its set or reason fails in 126 cases, e.g. results=""; issue.ref=absent; position=0; fixed=[]; filed=[]; blockers=""; branch=""; pullRequest=""; gate.json: No such key: ref
  RULE/SET: RULE  SET FAILS   Repository/RecordIssueGate: waitingOnHuman: its when holds but its set or reason fails in 21 cases, e.g. results=""; issue.ref=absent; position=0; fixed=[]; filed=[]; blockers=""; branch=""; pullRequest=""; gate.json: No such key: ref
  RULE/GAP: RULE  GAP         Repository/RecordIssueWaiting: 147 of 149 cases match no rule with every form answered and no re-ask, e.g. results=""; issueWaiting={}; issueWaiting.issue=absent; issue.ref=absent; pullRequest=""; issueWaiting.url=absent; issueWaiting.why=absent; issueWaiting.steps=absent; position=0; blockers=""; branch=""
  RULE/SET: RULE  SET FAILS   Repository/RecordIssueWaiting: recorded: its when holds but its set or reason fails in 147 cases, e.g. results=""; issueWaiting={}; issueWaiting.issue=absent; issue.ref=absent; pullRequest=""; issueWaiting.url=absent; issueWaiting.why=absent; issueWaiting.steps=absent; position=0; blockers=""; branch="": No such key: issue
  RULE/NO: RULE  NO CASE     Repository/WaitForReleaseTurn: recheck: no rule of the table sends it (the chart routes it)
  RULE/GAP: RULE  GAP         Repository/WaitForReleaseTurn: 10 of 23 cases match no rule with every form answered and no re-ask, e.g. turn.json
  RULE/GAP: RULE  GAP         Repository/RecordVersionGate: 69 of 71 cases match no rule with every form answered and no re-ask, e.g. fixed=[]; filed=[]; repository="acme/server"; version-gate.json
  RULE/SET: RULE  SET FAILS   Repository/RecordVersionGate: passed: its when holds but its set or reason fails in 45 cases, e.g. fixed=[]; filed=[]; repository="acme/server"; version-gate.json: No such key: headSha
  RULE/SET: RULE  SET FAILS   Repository/RecordVersionGate: waitingOnHuman: its when holds but its set or reason fails in 12 cases, e.g. fixed=[]; filed=[]; repository="acme/server"; version-gate.json: No such key: why
  RULE/SET: RULE  SET FAILS   Repository/RerunPublishJob: rerun: its when holds but its set or reason fails in 3 cases, e.g. publishRerun.job="x"; publishRerun.flakeIssue="acme/server#91"; filedIssues=["acme/server#91: The publish job loses its runner"]; filed=absent: No such key: filed
  smoke: FAIL       smoke-Followup-waitingOnHuman (route CollectIssues:nothingToDo: not found;route GatherResults:gathered: not found;route CheckpointRoot:revise: not found) (logs/check/smoke-Followup-waitingOnHuman.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Repository as Repository
  participant Repository_agent as Repository agent
  actor Person
  participant PullRequest as PullRequest
  participant PullRequest_agent as PullRequest agent
  Followup->>Followup_agent: CollectIssues (issues, projectRoot, rootTicket)
  Followup_agent-->>Followup: CollectIssues_rounds, candidates, lanes, repositories, rootTicketKind, setAside
  Followup->>Followup_agent: PrepareRepositories (inCloud, projectRoot, repositories)
  Followup_agent-->>Followup: PrepareRepositories_rounds, prepared
  Shared-->>Followup: GatherResults reads repositories/*.json
  Followup->>Followup_agent: StartLanes (lane-brief.md, batchSize, laneBriefTemplate, prepared, projectRoot, repositories)
  Followup_agent-->>Followup: lane-brief.md, StartLanes_rounds, issueNotes, lanes
  Followup->>Followup_agent: CheckpointRoot (issueTable, projectRoot, rootTicket, setAsideList, waitingList)
  Followup_agent-->>Followup: CheckpointRoot_rounds, checkpointUrl
  Followup->>Followup_agent: DecideNote (filedList, fixedList, issueTable, projectRoot, rootTicket, setAsideList, waitingList)
  Followup_agent-->>Followup: DecideNote_rounds, notePath, noteReason
  loop each item of vars.lanes
    Followup->>+Repository: RunRepositories spawns Repository (id, repository, layer, dependsOn, checkout, mechanics, issues, peers, sessionBranch, laneBrief, reviewerBrief, projectRoot)
      Repository->>Shared: PickNextIssue writes repositories/*.json
      Repository->>Repository_agent: ClaimIssue (issue, position, projectRoot, repository, results)
      Repository_agent-->>Repository: ClaimIssue_rounds, claim, position, results
      Repository->>Person: AskBranchName: asks branch
      Person-->>Repository: answers branch
      Repository->>Shared: AskBranchName writes repositories/*.json
      Repository->>Repository_agent: FixIssue (branch, checkout, dependsOn, filed, issue, laneBrief, lastMerged, lowerRelease, mechanics, projectRoot, pullRequest, repository)
      Repository_agent-->>Repository: FixIssue_rounds, change, filed, filedIssues, headSha, neededRepository, pullRequest
      Repository->>Repository_agent: MarkIssueWaiting (issue, neededRepository, projectRoot, pullRequest, repository)
      Repository_agent-->>Repository: MarkIssueWaiting_rounds, issueWaiting
      Repository->>Repository_agent: MarkRestWaiting (blockers, issues, projectRoot, repository, results)
      Repository_agent-->>Repository: MarkRestWaiting_rounds, restMarked
      Shared-->>Repository: WaitForReleaseTurn reads repositories/*.json
      Repository->>Shared: WaitForReleaseTurn writes repositories/*.json
      Repository->>Shared: CloseRepository writes repositories/*.json
      loop each item of [vars.issue]
        Repository->>+PullRequest: RunIssueGate spawns PullRequest (id, kind, repository, checkout, laneBrief, reviewerBrief, projectRoot, branch, pullRequest, headSha, issue, riskNote)
          PullRequest->>PullRequest_agent: WaitForCi (afterCi, attempts, head, pullRequest, repository)
          PullRequest_agent-->>PullRequest: WaitForCi_rounds, attempts, ci
          PullRequest->>PullRequest_agent: NameRisk (head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, repository, riskNote, verdict)
          PullRequest_agent-->>PullRequest: NameRisk_rounds, risk, riskAreas
          PullRequest->>PullRequest_agent: RepairCi (branch, checkout, ci, filed, head, issue, laneBrief, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RepairCi_rounds, filed, filedIssues, head, repairedHead, repairedJobs
          PullRequest->>PullRequest_agent: RerunFailedJobs (ci, filed, head, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RerunFailedJobs_rounds, filed, filedIssues, rerun
          PullRequest->>PullRequest_agent: MarkWaiting (attempts, ci, head, issue, kind, projectRoot, pullRequest, records, repository, verdict)
          PullRequest_agent-->>PullRequest: MarkWaiting_rounds, waiting
          PullRequest->>PullRequest_agent: ReviewPullRequest (filed, head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, records, repository, reproduceRequest, reviewerBrief, risk, riskAreas)
          PullRequest_agent-->>PullRequest: ReviewPullRequest_rounds, filed, filedIssues, findings, reproduction, reviewedHead, triedToBreak
          PullRequest->>PullRequest_agent: MergePullRequest (attempts, head, issue, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: MergePullRequest_rounds, afterCi, attempts, head, merge, mergeCommit, outcome, reproduceRequest, reproduced
          PullRequest->>PullRequest_agent: PostRecord (head, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: PostRecord_rounds, outcome, recordUrl
          PullRequest->>Shared: HandBack writes gates/*.json
          PullRequest->>PullRequest_agent: JudgeFindings (filed, findings, head, issue, kind, pass, projectRoot, pullRequest, records, repository, reproduced, reproduction, risk, triedToBreak)
          PullRequest_agent-->>PullRequest: JudgeFindings_rounds, afterCi, decision, filed, filedIssues, gateLine, lastReviewed, pass, record, records, reproduceRequest, reproduced, toReproduce, verdict
          PullRequest->>PullRequest_agent: FixFindings (branch, checkout, filed, fixed, head, issue, laneBrief, projectRoot, pullRequest, repository, verdict)
          PullRequest_agent-->>PullRequest: FixFindings_rounds, filed, filedIssues, fixed, fixedHead, fixedIds, head
          Note over PullRequest: again: WaitForCi —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: WaitForCi —timedOut→ MarkWaiting
          Note over PullRequest: again: WaitForCi —failed→ MarkWaiting
          Note over PullRequest: again: WaitForCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: NameRisk —failed→ MarkWaiting
          Note over PullRequest: again: NameRisk —checkFailed→ MarkWaiting
          Note over PullRequest: again: RepairCi —repaired→ WaitForCi
          Note over PullRequest: again: RepairCi —failed→ MarkWaiting
          Note over PullRequest: again: RepairCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —rerun→ WaitForCi
          Note over PullRequest: again: RerunFailedJobs —failed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —checkFailed→ MarkWaiting
          Note over PullRequest: again: MarkWaiting —failed→ HandBack
          Note over PullRequest: again: MarkWaiting —checkFailed→ HandBack
          Note over PullRequest: again: ReviewPullRequest —failed→ MarkWaiting
          Note over PullRequest: again: ReviewPullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —merged→ HandBack
          Note over PullRequest: again: MergePullRequest —headMoved→ WaitForCi
          Note over PullRequest: again: MergePullRequest —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —failed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: PostRecord —recordPosted→ HandBack
          Note over PullRequest: again: PostRecord —failed→ MarkWaiting
          Note over PullRequest: again: PostRecord —checkFailed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —merge→ RouteByKind
          Note over PullRequest: again: JudgeFindings —reverify→ FixFindings
          Note over PullRequest: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over PullRequest: again: JudgeFindings —waitingOnHuman→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —failed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —checkFailed→ MarkWaiting
          Note over PullRequest: again: FixFindings —fixed→ WaitForCi
          Note over PullRequest: again: FixFindings —failed→ MarkWaiting
          Note over PullRequest: again: FixFindings —checkFailed→ MarkWaiting
        PullRequest-->>-Repository: merged | passed | waitingOnHuman (RunIssueGate joins)
      end
      Shared-->>Repository: WaitForLowerRelease reads repositories/*.json
      Repository->>Repository_agent: PrepareVersion (checkout, laneBrief, mechanics, projectRoot, repository, results)
      Repository_agent-->>Repository: PrepareVersion_rounds, releaseStatus, version, versionHead, versionPullRequest
      Shared-->>Repository: RecordIssueGate reads gates/*.json
      loop each item of [params.id]
        Repository->>+PullRequest: RunVersionGate spawns PullRequest (id, kind, repository, checkout, laneBrief, reviewerBrief, projectRoot, branch, pullRequest, headSha, issue, riskNote)
          PullRequest->>PullRequest_agent: WaitForCi (afterCi, attempts, head, pullRequest, repository)
          PullRequest_agent-->>PullRequest: WaitForCi_rounds, attempts, ci
          PullRequest->>PullRequest_agent: NameRisk (head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, repository, riskNote, verdict)
          PullRequest_agent-->>PullRequest: NameRisk_rounds, risk, riskAreas
          PullRequest->>PullRequest_agent: RepairCi (branch, checkout, ci, filed, head, issue, laneBrief, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RepairCi_rounds, filed, filedIssues, head, repairedHead, repairedJobs
          PullRequest->>PullRequest_agent: RerunFailedJobs (ci, filed, head, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RerunFailedJobs_rounds, filed, filedIssues, rerun
          PullRequest->>PullRequest_agent: MarkWaiting (attempts, ci, head, issue, kind, projectRoot, pullRequest, records, repository, verdict)
          PullRequest_agent-->>PullRequest: MarkWaiting_rounds, waiting
          PullRequest->>PullRequest_agent: ReviewPullRequest (filed, head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, records, repository, reproduceRequest, reviewerBrief, risk, riskAreas)
          PullRequest_agent-->>PullRequest: ReviewPullRequest_rounds, filed, filedIssues, findings, reproduction, reviewedHead, triedToBreak
          PullRequest->>PullRequest_agent: MergePullRequest (attempts, head, issue, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: MergePullRequest_rounds, afterCi, attempts, head, merge, mergeCommit, outcome, reproduceRequest, reproduced
          PullRequest->>PullRequest_agent: PostRecord (head, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: PostRecord_rounds, outcome, recordUrl
          PullRequest->>Shared: HandBack writes gates/*.json
          PullRequest->>PullRequest_agent: JudgeFindings (filed, findings, head, issue, kind, pass, projectRoot, pullRequest, records, repository, reproduced, reproduction, risk, triedToBreak)
          PullRequest_agent-->>PullRequest: JudgeFindings_rounds, afterCi, decision, filed, filedIssues, gateLine, lastReviewed, pass, record, records, reproduceRequest, reproduced, toReproduce, verdict
          PullRequest->>PullRequest_agent: FixFindings (branch, checkout, filed, fixed, head, issue, laneBrief, projectRoot, pullRequest, repository, verdict)
          PullRequest_agent-->>PullRequest: FixFindings_rounds, filed, filedIssues, fixed, fixedHead, fixedIds, head
          Note over PullRequest: again: WaitForCi —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: WaitForCi —timedOut→ MarkWaiting
          Note over PullRequest: again: WaitForCi —failed→ MarkWaiting
          Note over PullRequest: again: WaitForCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: NameRisk —failed→ MarkWaiting
          Note over PullRequest: again: NameRisk —checkFailed→ MarkWaiting
          Note over PullRequest: again: RepairCi —repaired→ WaitForCi
          Note over PullRequest: again: RepairCi —failed→ MarkWaiting
          Note over PullRequest: again: RepairCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —rerun→ WaitForCi
          Note over PullRequest: again: RerunFailedJobs —failed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —checkFailed→ MarkWaiting
          Note over PullRequest: again: MarkWaiting —failed→ HandBack
          Note over PullRequest: again: MarkWaiting —checkFailed→ HandBack
          Note over PullRequest: again: ReviewPullRequest —failed→ MarkWaiting
          Note over PullRequest: again: ReviewPullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —merged→ HandBack
          Note over PullRequest: again: MergePullRequest —headMoved→ WaitForCi
          Note over PullRequest: again: MergePullRequest —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —failed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: PostRecord —recordPosted→ HandBack
          Note over PullRequest: again: PostRecord —failed→ MarkWaiting
          Note over PullRequest: again: PostRecord —checkFailed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —merge→ RouteByKind
          Note over PullRequest: again: JudgeFindings —reverify→ FixFindings
          Note over PullRequest: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over PullRequest: again: JudgeFindings —waitingOnHuman→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —failed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —checkFailed→ MarkWaiting
          Note over PullRequest: again: FixFindings —fixed→ WaitForCi
          Note over PullRequest: again: FixFindings —failed→ MarkWaiting
          Note over PullRequest: again: FixFindings —checkFailed→ MarkWaiting
        PullRequest-->>-Repository: merged | passed | waitingOnHuman (RunVersionGate joins)
      end
      Repository->>Repository_agent: MarkReleaseWaiting (mechanics, npm, projectRoot, publish, repository, results, versionPullRequest)
      Repository_agent-->>Repository: MarkReleaseWaiting_rounds, releaseWaiting
      Shared-->>Repository: RecordVersionGate reads gates/version-*.json
      Shared-->>Repository: CheckReleaseHolds reads repositories/*.json
      Repository->>Repository_agent: AskFirstPublish (lower-releases.json, mechanics, projectRoot, repository, version)
      Repository_agent-->>Repository: AskFirstPublish_rounds, releaseWaiting
      Repository->>Repository_agent: HoldRelease (lower-releases.json, projectRoot, repository, version)
      Repository_agent-->>Repository: HoldRelease_rounds, releaseWaiting
      Repository->>Repository_agent: MergeVersion (headMoves, repository, versionHead, versionPullRequest)
      Repository_agent-->>Repository: MergeVersion_rounds, headMoves, releaseMerge, versionHead
      Repository->>Repository_agent: WaitForPublish (mechanics, publishReruns, releaseMerge, repository, version)
      Repository_agent-->>Repository: WaitForPublish_rounds, publish, publishReruns
      Repository->>Repository_agent: ConfirmVersions (version)
      Repository_agent-->>Repository: ConfirmVersions_rounds, npm, releaseStatus, versions
      Repository->>Repository_agent: AskTrustedPublisher (mechanics, projectRoot, publish, repository, version, versionPullRequest)
      Repository_agent-->>Repository: AskTrustedPublisher_rounds, releaseWaiting
      Repository->>Repository_agent: RerunPublishJob (filed, projectRoot, publish, repository)
      Repository_agent-->>Repository: RerunPublishJob_rounds, filed, filedIssues, publishRerun
      Note over Repository: again: ClaimIssue —alreadyClaimed→ PickNextIssue
      Note over Repository: again: ClaimIssue —checkFailed→ MarkIssueWaiting
      Note over Repository: again: AskBranchName —named→ PickNextIssue
      Note over Repository: again: FixIssue —failed→ MarkIssueWaiting
      Note over Repository: again: FixIssue —checkFailed→ MarkIssueWaiting
      Note over Repository: again: MarkIssueWaiting —failed→ RecordIssueWaiting
      Note over Repository: again: MarkIssueWaiting —checkFailed→ RecordIssueWaiting
      Note over Repository: again: MarkRestWaiting —marked→ CheckRelease
      Note over Repository: again: MarkRestWaiting —failed→ CheckRelease
      Note over Repository: again: MarkRestWaiting —checkFailed→ CheckRelease
      Note over Repository: again: RunIssueGate —childFailed→ MarkIssueWaiting
      Note over Repository: again: WaitForLowerRelease —lowerReleased→ FixIssue
      Note over Repository: again: WaitForLowerRelease —lowerBlocked→ MarkIssueWaiting
      Note over Repository: again: RecordIssueWaiting —recorded→ PickNextIssue
      Note over Repository: again: PrepareVersion —nothingReleasable→ CloseRepository
      Note over Repository: again: PrepareVersion —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: RecordIssueGate —merged→ PickNextIssue
      Note over Repository: again: RecordIssueGate —waitingOnHuman→ PickNextIssue
      Note over Repository: again: RunVersionGate —childFailed→ MarkReleaseWaiting
      Note over Repository: again: MarkReleaseWaiting —marked→ CloseRepository
      Note over Repository: again: MarkReleaseWaiting —failed→ CloseRepository
      Note over Repository: again: MarkReleaseWaiting —checkFailed→ CloseRepository
      Note over Repository: again: RecordVersionGate —waitingOnHuman→ CloseRepository
      Note over Repository: again: AskFirstPublish —commented→ CloseRepository
      Note over Repository: again: AskFirstPublish —failed→ CloseRepository
      Note over Repository: again: AskFirstPublish —checkFailed→ CloseRepository
      Note over Repository: again: HoldRelease —commented→ CloseRepository
      Note over Repository: again: HoldRelease —failed→ CloseRepository
      Note over Repository: again: HoldRelease —checkFailed→ CloseRepository
      Note over Repository: again: MergeVersion —headMoved→ RunVersionGate
      Note over Repository: again: MergeVersion —headKeepsMoving→ MarkReleaseWaiting
      Note over Repository: again: MergeVersion —failed→ MarkReleaseWaiting
      Note over Repository: again: MergeVersion —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —publishFailed→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —expired→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —timedOut→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —failed→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: ConfirmVersions —served→ CloseRepository
      Note over Repository: again: ConfirmVersions —notServed→ MarkReleaseWaiting
      Note over Repository: again: ConfirmVersions —failed→ MarkReleaseWaiting
      Note over Repository: again: ConfirmVersions —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: AskTrustedPublisher —commented→ CloseRepository
      Note over Repository: again: AskTrustedPublisher —failed→ CloseRepository
      Note over Repository: again: AskTrustedPublisher —checkFailed→ CloseRepository
      Note over Repository: again: RerunPublishJob —rerun→ WaitForPublish
      Note over Repository: again: RerunPublishJob —failed→ MarkReleaseWaiting
      Note over Repository: again: RerunPublishJob —checkFailed→ MarkReleaseWaiting
    Repository-->>-Followup: released | nothingToRelease | waitingOnHuman (RunRepositories joins)
  end
  Followup->>Followup_agent: WriteNote (handoff-note.md, filedList, fixedList, issueTable, noteReason, projectRoot, waitingList)
  Followup_agent-->>Followup: handoff-note.md, WriteNote_rounds
  Followup->>Followup_agent: PublishNote (handoff-note.md, notePath, projectRoot, rootPullRequest, rootTicket)
  Followup_agent-->>Followup: PublishNote_rounds, notePublished
  Followup->>Followup_agent: MarkRootTicket (projectRoot, rootTicket, rootTicketKind, waitingList)
  Followup_agent-->>Followup: MarkRootTicket_rounds, ticketMark
  Note over Followup: again: CheckpointRoot —checkpointed→ DecideNote
  Note over Followup: again: CheckpointRoot —failed→ DecideNote
  Note over Followup: again: CheckpointRoot —checkFailed→ DecideNote
  Note over Followup: again: DecideNote —failed→ CheckWaiting
  Note over Followup: again: DecideNote —checkFailed→ CheckWaiting
  Note over Followup: again: RunRepositories —repositoriesDone→ GatherResults
  Note over Followup: again: RunRepositories —childFailed→ GatherResults
  Note over Followup: again: WriteNote —failed→ CheckWaiting
  Note over Followup: again: WriteNote —checkFailed→ CheckWaiting
  Note over Followup: again: PublishNote —notePublished→ CheckWaiting
  Note over Followup: again: PublishNote —failed→ CheckWaiting
  Note over Followup: again: PublishNote —checkFailed→ CheckWaiting
  Note over Followup: again: MarkRootTicket —marked→ ReportToHuman
  Note over Followup: again: MarkRootTicket —failed→ ReportToHuman
  Note over Followup: again: MarkRootTicket —checkFailed→ ReportToHuman
```

## Review

Verdict: `accepted`.

- **design** PullRequest: when CI is red after `mergeAfterFix`, RepairCi's new code is merged on green CI without another review, under a record written for an earlier head. The source does not settle this case. MAPPING.md records the behaviour as (assumed). Fix: None required. If the owner wants the repair reviewed, have RepairCi set `afterCi` to `review` when it follows a verdict. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 18 advisory finding(s).
