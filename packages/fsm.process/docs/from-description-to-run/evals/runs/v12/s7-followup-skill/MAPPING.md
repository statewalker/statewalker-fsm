# MAPPING

The source is `source.md` (the skill `followup`). States are `Process/State`. `PrepareRepository` is a library process that no state spawns (see Departures of RESULT.md); `FollowUp/PrepareRepositories` is the step the run takes.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Start from what the human names" / "Read those four before step 1." | `FollowUp/CollectIssues` (in `FollowUp/Intake`) | agent work, checked, bounded |
| "For each issue, check three things" / "it is open" / "it has no live claim" / "it is not a duplicate" | `FollowUp/CheckIssues`, child `IntakeIssueCheck/IntakeInspectIssue`, `IntakeIssueCheck/IntakePublishVerdict` | per-item work, agent work per issue |
| (engine) serves "set aside with a stated reason" | `FollowUp/IntakeRecordChecks` | join, decision |
| "Group the issues by repository." / "Order the repositories by layer, using the project table in `docs/projects.md`, so lower layers merge and release first." / "Within a repository, order the issues as follows" / "bugs before features" / "an issue that another one builds on before that other one" / "by issue number" / "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `FollowUp/OrderLanes` | agent work, checked, bounded |
| (engine) serves "Start the lanes": no lane, no claim | `FollowUp/LanesStart` (in `FollowUp/Lanes`) | decision |
| (engine) serves "the lane brief from [LANE-BRIEF.md](LANE-BRIEF.md)" | `FollowUp/CheckBriefs` | a decision on the two brief files |
| (engine) a missing brief is asked for, never rewritten | `FollowUp/AskBriefFiles` | a person's step |
| "the session claims each issue" | `FollowUp/ClaimIssues` | agent work, checked, bounded |
| "For each repository:" / "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." / "List its deferred bugs." / "Note its release mechanics" / "Lanes get one branch name per repository: the session branch." | `FollowUp/PrepareRepositories` | per-item work, agent work |
| (engine) the same stage as a library process, not spawned | `PrepareRepository/CheckoutRepository`, `PrepareRepository/PublishRepository` | agent work, a publish step |
| "Write the lane brief from [LANE-BRIEF.md](LANE-BRIEF.md) into the scratchpad." / "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or "first publish needed"." / "Split a lane of more than about seven issues into sequential batches" / "The last batch owns the release." | `FollowUp/PlanLanes` | agent work, checked |
| "Start one background lane per repository, all at once." / "Done when every lane is running and none of their issues overlap." | `FollowUp/RunLanes`, children `RunLane` | a parallel group: one lane per repository |
| (engine) serves "the numbered **Waiting on human** list" | `FollowUp/ComposeLaneResults` | join: one part per lane |
| (engine) serves "A **lane** is one subagent working one repository's issues strictly in sequence." | `RunLane/LanesOpenLane` | the lane's starting values |
| "working one repository's issues strictly in sequence" / "For each handback:" | `RunLane/WorkIssue` | per-item work, in sequence: a decision |
| "Ask the human for another branch name before starting the rest of that lane" | `RunLane/AskBranchName` | a person's step |
| "The lane then stops for that repository and hands back." | `RunLane/ListUnstarted` | agent work, checked |
| "A lane restarts that branch from `origin/main` only after its previous pull request has **merged**." / "The restarted branch may then be pushed with `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `RunLane/PrepareBranch` | agent work |
| "requires tests first" / "become new issues in the project's own tracker, after a duplicate check" | `RunLane/FixIssue` | agent work, checked |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `RunLane/LandPullRequest`, `RunLane/AwaitChecks` | a composite; a wait for CI |
| "Re-run only the failed jobs, and file the flake in the project's tracker" / "If the same flake fails on `main` and skips a deploy, raise it on its issue." | `RunLane/HandleFailedChecks` | agent work |
| "Launch **one fresh reviewer** in the background" / "Name the risk the change carries, and ask the reviewer to try to break it: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys." / "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `RunLane/PrepareReview` | agent work |
| "**one fresh reviewer**" | `RunLane/ReviewChange` | agent work (the reviewer) |
| "**Judge** every finding yourself, by the rubric" / "A change that newly grants authority to requests that did not have it is class d." / "A test that exercises the code without the production path (for example, calling a handler directly instead of going through the real transport) is not evidence for the fix." / "A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request." | `RunLane/JudgeFindings` | agent work (judgement) |
| "Ask the reviewer to reproduce the fix through the shipped dependencies." | `RunLane/ReproduceFix` | agent work, at most once a pass |
| "**Send the verdict** to the lane" / "each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `RunLane/SendVerdict` | agent work |
| "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." / "re-verify after a critical fix (at most three passes)" | `RunLane/RouteVerdict` | a decision |
| (engine) serves "A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request." | `RunLane/ApplyFixes` | agent work |
| (engine) serves "Order the repositories by layer, using the project table in `docs/projects.md`, so lower layers merge and release first." | `RunLane/LanesMarkMergeReady` | marks this lane's merge turn |
| "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `RunLane/MergePullRequest` | agent work, checked |
| "That happens on `Waiting on human`, or when a critical finding is still open after three passes." / "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `RunLane/LeavePullRequestOpen` | agent work, checked |
| "A lane's last step hands back its repository's version pull request ("version packages")." | `RunLane/HandBackVersion` | agent work |
| (engine) serves "Order the repositories by layer, using the project table in `docs/projects.md`, so lower layers merge and release first." | `RunLane/AwaitLowerReleases` | a wait on lower layers |
| "Run the gate on it like any other pull request." | `RunLane/GateVersionPullRequest` | a decision around the same gate |
| "**A brand-new package:**" | `RunLane/CheckNewPackage` | agent work, then a decision |
| "a human must publish its first version and add its npm trusted publisher" / "Leave the version pull request that would release it open, because its publish would 404. Comment `Waiting on human: first publish of <package>` with the repository's own steps." | `RunLane/CommentFirstPublish` | agent work: a comment for the human |
| "**You** merge it" | `RunLane/MergeVersionPullRequest` | agent work, checked |
| "wait for the `publish` job on the merge commit, using a background until-loop" / "Use a background bash until-loop on the check runs, or the publish job, with a long timeout. Pollers in the foreground hit the 10-minute limit." | `RunLane/AwaitPublish` | a wait for the publish job |
| "**A 404 for a package that already exists** means npm has no trusted publisher for this repository." / "The job holds back that package's dependents too." | `RunLane/RoutePublish` | a decision |
| (engine) serves "Re-run only the failed jobs, and file the flake in the project's tracker" | `RunLane/HandleFailedPublish` | agent work |
| "Confirm the new versions with `npm view`." / "A green job is not proof that npm serves the versions." | `RunLane/ConfirmVersions` | agent work, checked |
| (engine) serves "A green job is not proof that npm serves the versions." | `RunLane/AwaitRegistry` | a wait before the next npm view |
| (engine) serves "A green job is not proof that npm serves the versions.": versions still missing | `RunLane/CommentMissingVersions` | agent work |
| "Comment the `npm trust github …` commands and "re-run the failed publish job". No code change is needed." | `RunLane/CommentTrustedPublisher` | agent work |
| (engine) serves "subagents return their findings as text in their final message" | `RunLane/LanesPublishResult` | publishes the lane's result |
| (engine) the hand-off composite, serves "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `FollowUp/HandOff`, `FollowUp/DecideRoot` | composite; a decision: was a root ticket named |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `FollowUp/CheckpointRoot` | agent work, checked |
| "only when the issues can't hold what is left" | `FollowUp/DecideNote` | a decision |
| "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left (`docs/process/handoffs.md`, "When to write a note"), and commit it in the session's root pull request." / "Keep it to what the next session needs to continue, and link what the pull requests and issues already say." / "a table of issue → pull request → release" / "the gate findings that were fixed before merging" / "every issue filed along the way" / "the numbered **Waiting on human** list" / "comment one line on the root ticket linking the note" | `FollowUp/WriteNote` | agent work, checked |
| "if the list is not empty, label the ticket `ready-for-human`" / "A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `FollowUp/DecideLabel` | a decision |
| "if the list is not empty, label the ticket `ready-for-human`" | `FollowUp/LabelRoot` | agent work |
| "A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `FollowUp/CommentWayfinder` | agent work |
| "report the same to the human, leading with what is blocked on them" | `FollowUp/ReportToHuman` | agent work, checked |
| (engine) process roots | `FollowUp/FollowUp`, `IntakeIssueCheck/IntakeIssueCheck`, `RunLane/RunLane`, `PrepareRepository/PrepareRepository` | the processes |

## Sentences moved or left out, done when, otherwise, ends, loops, outside resources, conflicts

| row | route |
| --- | --- |
| "Resolve a set of follow-up issues across projects, one by one: claim, fix, gate, merge, release, hand off." and "**follow-up issues**: the per-project issues a research ticket, a spec or a review filed" | out of scope as a state: purpose and definition; the root's outcome states it |
| "`docs/process/README.md` sets the landing order and the release", "`docs/process/merging.md` defines the gate", "`docs/process/prevention.md` requires tests first", "`docs/agents/issue-tracker.md` defines the claims" | moved: parameters naming the documents, read by the agent states that need them; the source says it repeats none of them |
| "which **you** run for every pull request, because lanes have no Agent tool to launch a reviewer" | moved: the gate runs inside `RunLane/LandPullRequest` (`PrepareReview` to `RouteVerdict`), with the session and reviewer roles |
| "never retry inside a test or push an empty commit", "They never ride along in an unrelated pull request.", "never restart the branch over an open pull request" | moved: rules in the prompts and checks of `HandleFailedChecks`, `FixIssue`, `PrepareBranch` |
| "give each its own ports (port 0)", "reviewers work in their own scratch clones, never in a lane's checkout", "stop only processes you started yourself, never by name" | out of scope as states: conduct in a shared container, for the agents |
| "its previous pull request", "a repository, a pull request, a head SHA and a ticket", "a handoff note" | out of scope as states: artifacts carried in cells |
| Done when "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `FollowUp/OrderLanes` check, with `FollowUp/IntakeRecordChecks` |
| Done when "Done when every lane is running and none of their issues overlap." | `FollowUp/PlanLanes` check (no issue in two lanes), `FollowUp/RunLanes` (every lane spawned) |
| Done for a pull request "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `RunLane/MergePullRequest` (record posted) or `RunLane/LeavePullRequestOpen` (the comment) |
| otherwise: issue not open, claimed or duplicate | `IntakeIssueCheck/IntakeInspectIssue` `setAside`; listed in the report |
| otherwise: every issue set aside | `FollowUp/IntakeRecordChecks` `issuesSorted` to `FollowUp/DecideRoot` |
| otherwise: brief file missing and declined | `FollowUp/AskBriefFiles` `lanesEnded` to the hand-off |
| otherwise: push with --force-with-lease refused | `RunLane/PrepareBranch`: merge the previous squashed head |
| otherwise: no other branch named | `RunLane/AskBranchName` `declined` to `RunLane/ListUnstarted` |
| otherwise: no version pull request | `RunLane/HandBackVersion` `noVersionPullRequest` to `RunLane/LanesPublishResult` |
| otherwise: no root ticket | `FollowUp/DecideRoot` `noRootTicket`: no checkpoint, note or label; only the report |
| end `mergedAndClosed`: requires the issue's pull request is merged with its gate record posted, and the issue is closed | `RunLane/MergePullRequest` |
| end `waitingOnHuman`: requires the issue's pull request is left open, and the issue has a Waiting on human comment with the exact steps the human must take | `RunLane/LeavePullRequestOpen` |
| end `setAside`: requires the issue is in no lane, and the reason it was set aside is stated | `IntakeIssueCheck/IntakePublishVerdict` (event `setAside`) |
| end `clearedToMerge`: requires the last verdict's decision is merge, the pull request's head holds the fixes it asks for, and CI on that head is green | `RunLane/LandPullRequest` |
| end `leftOpen`: requires the pull request is open, and the last verdict's decision is Waiting on human, a critical finding is still open after three passes, or CI still fails after three fixes, with the failing checks named | `RunLane/LandPullRequest` (`leftOpen`) |
| end `mergeDecided`: requires the verdict is sent to the lane and its decision is merge | `RunLane/RouteVerdict` (`mergeAfterFix`, `clearedToMerge`): in the chart, not a child end |
| end `reverifyDecided`: requires the verdict is sent to the lane, its decision is re-verify, and fewer than three passes were run | `RunLane/RouteVerdict` (`reverifyAsked`): in the chart, not a child end |
| end `waitingDecided`: requires the verdict is sent to the lane, and its decision is Waiting on human or a critical finding is still open after three passes | `RunLane/RouteVerdict` (`leftOpen`, `versionLeftOpen`): in the chart, not a child end |
| end `released`: requires the version pull request is merged, and npm view shows every new version | `RunLane/ConfirmVersions` |
| end `releaseWaitingOnHuman`: requires the new versions are not all on npm, and the release's result names what waits on the human | `CommentFirstPublish`, `CommentTrustedPublisher`, `CommentMissingVersions`, `HandleFailedPublish`, `GateVersionPullRequest` |
| end `laneDone`: requires every issue of the lane is merged and closed or waiting on human (an issue not started waits for a branch name), and the release ended as released or waiting on human, or the repository had no version pull request and the lane's result says so | `RunLane/LanesPublishResult` |
| end `handedOff`: requires the human has the report leading with what is blocked on them, and, when the human named a root ticket, it is checkpointed | `FollowUp/ReportToHuman` |
| end `checkFailed`: a step failed its check three times | in `FollowUp` and the children; in `RunLane` it goes to `RunLane/LanesPublishResult` |
| ends `failed`, `timedOut`, `childFailed` (engine) | an agent failing or running out of time; `childFailed` when an `IntakeIssueCheck` child fails |
| end `passed`: the issue may enter a lane | `IntakeIssueCheck/IntakePublishVerdict` |
| end `prepared` | `PrepareRepository/PublishRepository` |
| loop `PrepareRepositories` back to `PrepareRepositories`: "For each repository:" | bound 20 |
| loop `WorkIssue` back to `WorkIssue`: "For each handback:" | bound 20 |
| loop `AskBranchName` back to `WorkIssue`: "Ask the human for another branch name before starting the rest of that lane" | unbounded (a person answers each round) |
| loop `GatePullRequest` back to `ApplyFixes`: "re-verify after a critical fix (at most three passes)" | bound 3 (the chart: `RunLane/RouteVerdict` to `RunLane/ApplyFixes`) |
| loop `HandleFailedChecks` back to `AwaitChecks`: "Re-run only the failed jobs, and file the flake in the project's tracker" | bound 3 |
| loop `HandleFailedChecks` back to `ApplyFixes`: "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | bound 3 |
| loop `JudgeFindings` back to `ReproduceFix`: "Ask the reviewer to reproduce the fix through the shipped dependencies." | bound 1 |
| loop `HandleFailedPublish` back to `AwaitPublish`: "Re-run only the failed jobs, and file the flake in the project's tracker" | bound 3 |
| loop `AwaitRegistry` back to `ConfirmVersions`: "A green job is not proof that npm serves the versions." | bound 3 |
| loop: any agent step back to itself on `revise` | bound 3 (`maxCheckRounds`), then `checkFailed` |
| outside: process documents | fake: a folder standing for the session's root repository, with the documents at the same paths |
| outside: skill folder | fake: a folder holding LANE-BRIEF.md and REVIEWER-BRIEF.md |
| outside: repositories | fake: bare repositories as origin, seeded with PUBLISHING.md or ci.yml, one with a hook refusing forced pushes; a script standing in for add_repo that logs each call |
| outside: code host (pull requests and CI) | fake: a script standing in for the gh CLI over the bare repositories, holding pull requests and check results in a state folder and logging each call |
| outside: issue tracker | fake: a script standing in for the gh CLI, its issues, comments and labels in a hidden folder and each call logged |
| outside: npm registry | fake: a script standing in for npm that answers view from a folder of package versions and logs each call |
| conflict: "Order the repositories by layer, using the project table in `docs/projects.md`, so lower layers merge and release first." / "Start one background lane per repository, all at once." | Lower layers merge and release first, yet all lanes start at once. The more specific wins for starting: every lane starts at once. The layer order governs landing: a higher layer's release waits until the lower layers' releases ended, and the lower layer goes first when several merges are ready (answers states:condition:RunLanes, gap:conflict:I24+I49). |
| conflict: "**merged and closed**" / "**waiting on human** with the exact steps the human must take" / "is set aside with a stated reason" | Each issue ends merged and closed or waiting on human, yet step 1 also sets issues aside. The more specific wins: an issue that fails the check of step 1 ends setAside; every issue in a lane ends in one of the other two (answer gap:conflict:I4+I5+I31). |
| conflict: "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." / "**You** merge it" | The lane merges a pull request whose decision is merge, yet the session merges the version pull request, which is gated like any other. The more specific wins: the lane merges the issues' pull requests, the session the version pull request (answer gap:conflict:I71+I76). |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `FollowUp`; out of run) | `AskBranchName`, `AskBriefFiles` | `lanesEnded` (`AskBriefFiles`), `briefsProvided`, `branchNamed`, `declined` |
| session | `AwaitLowerReleases`, `AwaitPublish`, `AwaitRegistry`, `CheckBriefs`, `CheckNewPackage`, `CheckoutRepository`, `CheckpointRoot`, `ClaimIssues`, `CollectIssues`, `CommentFirstPublish`, `CommentMissingVersions`, `CommentTrustedPublisher`, `CommentWayfinder`, `ConfirmVersions`, `HandleFailedPublish`, `IntakeInspectIssue`, `JudgeFindings`, `LabelRoot`, `ListUnstarted`, `MergeVersionPullRequest`, `OrderLanes`, `PlanLanes`, `PrepareRepositories`, `PrepareReview`, `ReportToHuman`, `ReproduceFix`, `SendVerdict`, `WriteNote` | `issuesSorted` (`CollectIssues`, `OrderLanes`), `handedOff`, `collected`, `briefsPresent`, `briefsMissing`, `claimed`, `repositoryPrepared`, `repositoriesPrepared`, `lanesPlanned`, `checkpointed`, `noteLinked`, `labelled`, `commented`, `unstartedListed`, `lowerReleasesEnded`, `releaseWaitingOnHuman` (`CommentFirstPublish`, `CommentMissingVersions`, `CommentTrustedPublisher`, `HandleFailedPublish`), `newPackageFound`, `noNewPackage`, `versionMerged`, `publishConcluded`, `publishRerun`, `released`, `registryBehind`, `versionsMissing`, `registryWaitPassed`, `reviewRequested`, `reproductionAsked`, `judged`, `reproductionReported`, `verdictSent`, `passed` (`IntakeInspectIssue`), `setAside` (`IntakeInspectIssue`), `repositoryReady` |
| lane | `ApplyFixes`, `AwaitChecks`, `FixIssue`, `HandBackVersion`, `HandleFailedChecks`, `LeavePullRequestOpen`, `MergePullRequest`, `PrepareBranch` | `branchReady`, `fixed`, `clearedToMerge` (`AwaitChecks`), `leftOpen` (`HandleFailedChecks`), `versionCleared` (`AwaitChecks`), `versionLeftOpen` (`HandleFailedChecks`), `mergedAndClosed`, `waitingOnHuman`, `versionHandedBack`, `noVersionPullRequest`, `handedBack`, `checksFailed`, `changeFailed`, `flakeRerun`, `fixesPushed` |
| reviewer | `ReviewChange` | `reviewed` |
| (check, decision, clock) | `ApplyFixes`, `AwaitChecks`, `AwaitLowerReleases`, `AwaitPublish`, `AwaitRegistry`, `CheckBriefs`, `CheckNewPackage`, `CheckoutRepository`, `CheckpointRoot`, `ClaimIssues`, `CollectIssues`, `CommentFirstPublish`, `CommentMissingVersions`, `CommentTrustedPublisher`, `CommentWayfinder`, `ConfirmVersions`, `DecideLabel`, `DecideNote`, `DecideRoot`, `FixIssue`, `GateVersionPullRequest`, `HandBackVersion`, `HandleFailedChecks`, `HandleFailedPublish`, `IntakeInspectIssue`, `IntakeRecordChecks`, `JudgeFindings`, `LabelRoot`, `LanesStart`, `LeavePullRequestOpen`, `ListUnstarted`, `MergePullRequest`, `MergeVersionPullRequest`, `OrderLanes`, `PlanLanes`, `PrepareBranch`, `PrepareRepositories`, `PrepareReview`, `ReportToHuman`, `ReproduceFix`, `ReviewChange`, `RoutePublish`, `RouteVerdict`, `SendVerdict`, `WorkIssue`, `WriteNote` | `issuesSorted` (`IntakeRecordChecks`), `lanesEnded` (`LanesStart`), `checkFailed`, `timedOut`, `revise`, `issuesPassed`, `lanesOrdered`, `rootNamed`, `noRootTicket`, `noteNeeded`, `issuesHold`, `labelNeeded`, `commentNeeded`, `nothingWaiting`, `branchBlocked`, `issueTaken`, `issueLimitReached`, `issuesDone`, `clearedToMerge` (`RouteVerdict`), `leftOpen` (`RouteVerdict`), `versionCleared` (`RouteVerdict`), `versionLeftOpen` (`RouteVerdict`), `versionSubmitted`, `versionGatePassed`, `releaseWaitingOnHuman` (`GateVersionPullRequest`), `publishGreen`, `publisherMissing`, `publishFailed`, `mergeAfterFix`, `reverifyAsked` |
| (handler, join) | `ApplyFixes`, `AwaitChecks`, `AwaitLowerReleases`, `AwaitPublish`, `AwaitRegistry`, `CheckBriefs`, `CheckIssues`, `CheckNewPackage`, `CheckoutRepository`, `CheckpointRoot`, `ClaimIssues`, `CollectIssues`, `CommentFirstPublish`, `CommentMissingVersions`, `CommentTrustedPublisher`, `CommentWayfinder`, `ComposeLaneResults`, `ConfirmVersions`, `FixIssue`, `HandBackVersion`, `HandleFailedChecks`, `HandleFailedPublish`, `IntakeInspectIssue`, `IntakePublishVerdict`, `JudgeFindings`, `LabelRoot`, `LanesMarkMergeReady`, `LanesOpenLane`, `LanesPublishResult`, `LeavePullRequestOpen`, `ListUnstarted`, `MergePullRequest`, `MergeVersionPullRequest`, `OrderLanes`, `PlanLanes`, `PrepareBranch`, `PrepareRepositories`, `PrepareReview`, `PublishRepository`, `ReportToHuman`, `ReproduceFix`, `ReviewChange`, `RunLanes`, `SendVerdict`, `WriteNote` | `lanesEnded` (`ComposeLaneResults`), `failed`, `childFailed`, `issuesChecked`, `lanesJoined`, `laneStarted`, `mergeMarked`, `laneDone`, `passed` (`IntakePublishVerdict`), `setAside` (`IntakePublishVerdict`), `prepared` |
| CI (out of run) |  |  |

## Goals

- `FollowUp` "every issue is merged and closed, waiting on human with exact steps, or set aside with a stated reason, and the human has the report": `RunLanes` (the lanes), `CheckIssues` and `IntakeRecordChecks` (set aside), `ReportToHuman` (the report). Ends: `handedOff` (`ReportToHuman`), `checkFailed` (a checked step failed three times), `failed` (an agent failed), `timedOut` (an agent ran out of time), `childFailed` (`CheckIssues`: an issue check failed).
- `Intake` "every issue sits in exactly one ordered lane, else it is set aside": `CollectIssues` (the list), `CheckIssues` (the reasons), `OrderLanes` (the lanes).
- `Lanes` "every issue of the lanes is merged and closed or waiting on human; every release ended": `RunLanes` through `RunLane`; "no lane started, nothing claimed": `LanesStart`, `AskBriefFiles`.
- `HandOff` "the human has the report, a named root ticket is checkpointed": `ReportToHuman`, `CheckpointRoot`; "the note": `WriteNote`; "the label or comment": `LabelRoot`, `CommentWayfinder`.
- `IntakeIssueCheck` "the issue is passed or set aside with a reason": `IntakeInspectIssue`, `IntakePublishVerdict`. Ends: `passed`, `setAside`, `checkFailed`, `failed`, `timedOut`.
- `RunLane` "every issue merged and closed or waiting on human": `MergePullRequest`, `LeavePullRequestOpen`, `ListUnstarted`; "the release ended or there was none": `ConfirmVersions`, the comment states, `HandBackVersion`; "the lane file records it": `LanesPublishResult`. Ends: `laneDone` (also after a failed check), `failed`, `timedOut`.
- `LandPullRequest` "cleared to merge or left open with the reason": `RouteVerdict`, `AwaitChecks`, `HandleFailedChecks`; it ends on `clearedToMerge`, `leftOpen`, `versionCleared`, `versionLeftOpen`, `checkFailed`, `failed`, `timedOut`.
- `PrepareRepository` "the shared data holds the repository's checkout, deferred bugs and release mechanics": `CheckoutRepository`, `PublishRepository`. Ends: `prepared`, `checkFailed`, `failed`, `timedOut`.
