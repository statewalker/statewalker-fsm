# RESULT

**The library is exported unproved.** The `Draw` stage failed, `verified` is false, and no final static verification ran to completion. The check did not report a timeout.

## Check summary

`logs/check/summary.txt`, quoted:

```
MAPPING.md: ok
STAGE FAILED (Draw: Check: static: ERROR RULE NO CASE FollowUp/HandOff/DecideLabel: commentNeeded: no case makes its rule hold (when size(vars.waitingList) > 0); nor with the data its witness route leaves (FollowUp/DecideLabel: the simulated data takes nothingWaiting, not commentNeeded (the route's earlier inputs decide it)); static: ERROR RULE NO CASE IntakeIssueCheck/IntakePublishVerdict: setAside: no case makes its rule hold (when vars.verdictLine.startsWith("ASIDE\t")); nor with the data its witness route leaves (IntakeIssueCheck/IntakePublishVerdict: the simulated data takes passed, not setAside (the route's)
```

The static check did **not** establish that there is no error. The `STAGE FAILED` line carries two `ERROR` entries; its text is cut off in the middle of the second:

> static: ERROR RULE NO CASE FollowUp/HandOff/DecideLabel: commentNeeded: no case makes its rule hold (when size(vars.waitingList) > 0); nor with the data its witness route leaves (FollowUp/DecideLabel: the simulated data takes nothingWaiting, not commentNeeded (the route's earlier inputs decide it))

> static: ERROR RULE NO CASE IntakeIssueCheck/IntakePublishVerdict: setAside: no case makes its rule hold (when vars.verdictLine.startsWith("ASIDE\t")); nor with the data its witness route leaves (IntakeIssueCheck/IntakePublishVerdict: the simulated data takes passed, not setAside (the route's)

## Stage failures

- stage: `Draw`
- reason (as given):

```
Check: static: ERROR RULE NO CASE FollowUp/HandOff/DecideLabel: commentNeeded: no case makes its rule hold (when size(vars.waitingList) > 0); nor with the data its witness route leaves (FollowUp/DecideLabel: the simulated data takes nothingWaiting, not commentNeeded (the route's earlier inputs decide it)); static: ERROR RULE NO CASE IntakeIssueCheck/IntakePublishVerdict: setAside: no case makes its rule hold (when vars.verdictLine.startsWith("ASIDE\t")); nor with the data its witness route leaves (IntakeIssueCheck/IntakePublishVerdict: the simulated data takes passed, not setAside (the route's)
```

The work so far is exported unproved.

What the two entries say: the check found no case that makes these rules hold, so it did not show that the events can be produced.

- `FollowUp/HandOff/DecideLabel`, event `commentNeeded`: a named root ticket that is a Wayfinder ticket, with a non-empty waiting list.
- `IntakeIssueCheck/IntakePublishVerdict`, event `setAside`: a verdict line starting with `ASIDE`.

I did not determine whether the rules are wrong or the check only lacks the cases to reach them.

## Verification

The final `logs/check/summary.txt` holds no `static:` line, no standalone `ERROR` or `warn` line and no `paths:` line. Its only lines are `MAPPING.md: ok` and the `STAGE FAILED` line quoted above. `logs/coverage.json` agrees: `static` is null and `line`, `smoke` and `paths` are empty. Its `errors: 0` and `warnings: 0` mean that nothing was counted, not that nothing is wrong.

So this proves **none** of the following: that every state and end is reachable from the start, that every trigger is deterministic and can produce the events its transitions need, or that every read is written on the way in. No generated path was run. No path was written by an agent. The `MAPPING.md: ok` line says only that the mapping passed its lint.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| data:root-ticket-for-list | When the human gives a list of references instead of a root ticket, which ticket gets the checkpoint, the note link and the label? | No root ticket: skip the ticket comments and only report to the human. The text allows starting from a plain list ("or a list of `owner/repo#n` references"), so a root ticket is not required. Each issue still gets its own `Waiting on human` comment from the gate or release step. | assume | expert |
| data:root-pull-request | Where does the session's root pull request come from? No step opens one. | The session opens it when it writes the handoff note, or uses the one it already has open. The note is written only when the issues can't hold what is left, so most runs need no root pull request. | assume | expert |
| data:comment-without-note | When no handoff note is written because the issues hold what is left, what does the line on the root ticket link? | Skip the line: the checkpoint comment is enough. The line exists only to link the note, and the checkpoint is already on the root ticket. | assume | expert |
| data:deferred-bugs-use | What is the list of deferred bugs used for? | Pass it to the lane as per-issue notes, so the lane knows the bugs already known around its issues. Do not add them to the lane's issues: the set is what the human named, and problems outside an issue's scope "never ride along in an unrelated pull request". | assume | expert |
| outside:tracker-access | Which tracker and code host hold the issues and pull requests, and how does the run reach them? | GitHub issues and pull requests through the gh CLI or the session's GitHub tools. The text implies GitHub throughout: "`owner/repo#n` references", "pull request", `expectedHeadSha`, `npm trust github …`. The choice of client is practice, not text. | fact | expert |
| outside:process-docs-location | Which repository holds docs/process/, docs/agents/ and docs/projects.md? | The session's root repository, read at run time. The text names one shared set of documents to read "before step 1", before any target repository is attached; only `PUBLISHING.md` and `ci.yml` are described as each repository's own. | assume | expert |
| outside:brief-files | LANE-BRIEF.md and REVIEWER-BRIEF.md are referred to but not provided. How does the run get them? | Read them at run time from the skill's own folder; that folder may be named by a parameter. The text links them relatively, "[LANE-BRIEF.md](LANE-BRIEF.md)" and "[REVIEWER-BRIEF.md](REVIEWER-BRIEF.md)", so they sit beside the skill file. Do not write replacements; if they are missing, ask the human. | fact | expert |
| outside:attach-outside-cloud | What does the run do to prepare a repository outside the cloud, and what does 'register it' mean? | Outside the cloud, use an existing checkout or clone it; 'register' is the cloud session's registration of the clone, skipped elsewhere. The text limits that step with "In the cloud", so the run is not cloud only. | assume | expert |
| states:condition:ClaimIssues | When does the session claim an issue? | All issues of the lanes at once, before the lanes start. The text says "the session claims each issue", not the lane, and early claims stop another session from taking an issue that is still queued. | assume | expert |
| states:next:CheckIssues | What does the run do when every issue is set aside and no lane is left to start? | Go straight to the hand-off: checkpoint the root ticket, if there is one, and report, giving the reason each issue was set aside. | assume | expert |
| states:condition:PlanLanes | Is "about seven" a judgement of the session or a fixed limit? | The session judges it. The text says "more than about seven issues" and gives the purpose: "so one agent's context does not have to hold them all". Seven is a guide, not a fixed limit. | fact | expert |
| states:condition:RunLanes | All lanes start at once: does a higher layer's repository have to wait for the lower layers before it merges or releases? | Its release waits until the lower layers' releases ended. The text orders repositories "so lower layers merge and release first", and a higher package should be released against the published lower ones. Work and issue merges run in parallel, with the lower layer going first when several are ready. A lower release counts as ended when it is published, has nothing to release, or is left waiting on human, so one blocked release does not hang the run. | assume | expert |
| states:bound:PrepareRepositories | How many repositories may one run take at most? | 20. The text sets no limit; this is a safety bound well above a usual run. | assume | expert |
| states:bound:WorkIssue | How many issues may one lane take at most, over all its batches? | 20. The text sets no limit; with batches of about seven, this is about three batches in one repository. | assume | expert |
| states:next:WorkIssue | When the pull request left open was the lane's last issue, does the lane still go on to the version pull request without asking for another branch name? | Yes: go on to the version pull request without asking. The branch name is needed only "before starting the rest of that lane", no issue is left to start, and the version pull request does not use the session branch. | assume | expert |
| states:next:AskBranchName | When the human names no other branch, what happens to the lane's remaining issues and its release? | The remaining issues are listed as waiting on human for a branch name, and what was merged is still released. Merged work should not stay unreleased because of an unrelated open pull request, and the version pull request does not need the session branch. | assume | expert |
| states:next:HandBackVersion | What does the lane do when the repository has no version pull request, for example because none of its pull requests merged? | End the lane without a release, and say so in the report. With no version pull request there is nothing to release and nothing for a human to do. | assume | expert |
| states:bound:AwaitChecks | How many rounds of checks may one head take when its failures are flakes, the first run included? | 3, the first run included. The text sets no number; a job that fails three times on one head should no longer be treated as a flake. | assume | expert |
| states:bound:ApplyFixes | How many times may the lane fix its own change to get CI green before the work on the pull request ends? | 3. The text sets no number; this matches its limit of three gate passes. After that the issue is `Waiting on human` with the failing checks named. | assume | expert |
| states:condition:ApplyFixes | After the decision merge after a fix, does the lane wait for green CI on the new head before it merges? | The lane waits for green CI on the new head, then merges. This is practice, not a sentence of the text: a fix makes a new head, and nobody merges a head whose checks have not passed. It fits the text's handback rule, "once CI on that head is green", and the merge with `expectedHeadSha`. No new review is needed unless the fix was for a critical finding. | fact | expert |
| states:condition:RouteVerdict | Does the first review count as one of the three passes? | Yes: three passes in all, the first review included. The text stops when "a critical finding is still open after three passes", so the simplest count covers every review of the pull request. | assume | expert |
| states:bound:JudgeFindings | How many times may one gate pass ask the reviewer for a reproduction before the findings are judged on what there is? | 1. The text says only "Ask the reviewer to reproduce the fix through the shipped dependencies", which is one request. If the reproduction still does not come, the fix is unproven: judge it that way, because a test that skips the production path "is not evidence for the fix". | assume | expert |
| states:next:RoutePublish | What happens when the publish job fails for a cause other than a 404 for an existing package? | A flake is re-run as on any CI job; any other cause waits on the human, naming the failed job and its error. The text's flake rule, "Re-run only the failed jobs, and file the flake in the project's tracker", covers CI jobs in general; sending other causes to the human is practice, not text. | fact | expert |
| states:next:ConfirmVersions | What happens when the publish job is green and npm view does not show a new version? | Check npm view again a few times, then wait on the human, naming the missing versions. This is practice, not text: the npm registry can take a few minutes to serve a new version. About 3 checks over some 10 minutes is enough. | fact | expert |
| states:condition:CheckpointRoot | When the human gave a list of references and no root ticket, where do the checkpoint, the note's link and the label go? | Nowhere: those steps are skipped and the report to the human holds it all, including the table and the numbered waiting list. This is the same choice as data:root-ticket-for-list. | assume | expert |
| states:bound:checks | How many times may an agent's step be sent back by the check of its outcome before the work ends? | 3. The text sets no number; if three attempts fail, a human should look. | assume | expert |
| gap:conflict:I24+I49 | Which rule wins: Lower layers merge and release first, yet all lanes start at once. The start is the more specific sentence for starting: every lane starts at once. How far the layer order then holds back merges and releases is asked (states:condition:RunLanes).? | The more specific rule wins for starting: "Start one background lane per repository, all at once". The layer order governs landing: a higher layer's release waits until the lower layers' releases ended, and lower layers go first when several merges are ready. | assume | expert |
| gap:conflict:I4+I5+I31 | Which rule wins: Each issue ends merged and closed or waiting on human, yet step 1 also sets issues aside. The more specific wins: an issue that fails the check of step 1 ends setAside; every issue in a lane ends in one of the other two.? | The more specific rule wins. Step 1 is done when every issue "sits in exactly one ordered lane, or is set aside with a stated reason". So a set-aside issue ends there and is reported with its reason; every issue in a lane ends merged and closed, or waiting on human. | fact | expert |
| gap:conflict:I71+I76 | Which rule wins: The lane merges a pull request whose decision is merge, yet the session merges the version pull request, which is gated like any other. The more specific wins: the lane merges the issues' pull requests, the session the version pull request.? | The more specific rule wins. For issues, "the lane posts the record, merges with `expectedHeadSha`"; for the version pull request, "**You** merge it", meaning the session, after the same gate. | fact | expert |
| states:next:AskBriefFiles | When a brief file is missing and the human does not provide it, what happens to the issues of the lanes? | Go straight to the hand-off: nothing is claimed or started, and the issues are listed as waiting on human for the missing file. The text does not cover a missing brief. This option fits its purpose because lanes and reviewers work from these briefs, so going on without one would make the work or the merge gate unreliable, while every issue must end either merged and closed or waiting on human with the exact steps to take (here: supply the named file and run again). | assume | expert |

The 22 rows of kind `assume` are assumptions of this result; each answer above gives its reason. Questions left open: none.

## Outside resources and fakes

These fakes are descriptions only: the work folder holds no `fixtures/` directory, so none was built.

- **process documents**: a folder standing for the session's root repository, with the documents at the same paths.
- **skill folder**: a folder holding LANE-BRIEF.md and REVIEWER-BRIEF.md.
- **repositories**: bare repositories as origin, seeded with PUBLISHING.md or ci.yml, one with a hook refusing forced pushes; a script standing in for add_repo that logs each call.
- **code host (pull requests and CI)**: a script standing in for the gh CLI over the bare repositories, holding pull requests and check results in a state folder and logging each call.
- **issue tracker**: a script standing in for the gh CLI, its issues, comments and labels in a hidden folder and each call logged.
- **npm registry**: a script standing in for npm that answers view from a folder of package versions and logs each call.

## Ambiguities and decisions

- Lower layers merge and release first, yet all lanes start at once. The more specific wins for starting: every lane starts at once. The layer order governs landing: a higher layer's release waits until the lower layers' releases ended, and the lower layer goes first when several merges are ready (answers states:condition:RunLanes, gap:conflict:I24+I49).
- Each issue ends merged and closed or waiting on human, yet step 1 also sets issues aside. The more specific wins: an issue that fails the check of step 1 ends setAside; every issue in a lane ends in one of the other two (answer gap:conflict:I4+I5+I31).
- The lane merges a pull request whose decision is merge, yet the session merges the version pull request, which is gated like any other. The more specific wins: the lane merges the issues' pull requests, the session the version pull request (answer gap:conflict:I71+I76).
- The other ambiguities are the questions above.

## Sequence

The output of `fsm.process` `sequence processes`, read off the definitions with no run. It is split into one block per diagram so each renders; the lines are unchanged.

```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant IntakeIssueCheck as IntakeIssueCheck
  participant IntakeIssueCheck_agent as IntakeIssueCheck agent
  participant Shared as Run's shared data
  actor role_human as human
  participant RunLane as RunLane
  participant RunLane_agent as RunLane agent
  Note over FollowUp: Intake
  FollowUp->>FollowUp_agent: CollectIssues (issueTrackerDoc, mergingDoc, preventionDoc, processReadmeDoc, request)
  FollowUp_agent-->>FollowUp: CollectIssues_rounds, foundIssues, issueList, orderedLanes, rootRef, rootTicket, setAsideIssues
  loop each item of vars.issueList
    FollowUp->>+IntakeIssueCheck: CheckIssues spawns IntakeIssueCheck (issue, id, namedIssues, issueTrackerDoc)
      IntakeIssueCheck->>IntakeIssueCheck_agent: IntakeInspectIssue (issue, issueTrackerDoc, namedIssues)
      IntakeIssueCheck_agent-->>IntakeIssueCheck: IntakeInspectIssue_rounds, duplicate, liveClaim, open, reason, verdictLine
      IntakeIssueCheck->>Shared: IntakePublishVerdict writes issue-checks/*.txt
      Note over IntakeIssueCheck: again: IntakeInspectIssue —setAside→ IntakePublishVerdict
    IntakeIssueCheck-->>-FollowUp: checkFailed | failed | timedOut | setAside | passed (CheckIssues joins)
  end
  Shared-->>FollowUp: IntakeRecordChecks reads issue-checks/*.txt
  FollowUp->>FollowUp_agent: OrderLanes (eligibleIssues, projectsDoc)
  FollowUp_agent-->>FollowUp: OrderLanes_rounds, orderedLanes, proposedLanes
  Note over FollowUp: Lanes
  FollowUp->>FollowUp_agent: CheckBriefs (laneBriefTemplate, reviewerBrief, skillFolder)
  FollowUp_agent-->>FollowUp: CheckBriefs_rounds, absentBriefs
  FollowUp->>FollowUp_agent: ClaimIssues (issueTrackerDoc, orderedLanes)
  FollowUp_agent-->>FollowUp: ClaimIssues_rounds, claimedIssues, repositoryRecords
  FollowUp->>role_human: AskBriefFiles: asks askBriefFiles
  role_human-->>FollowUp: answers askBriefFiles
  FollowUp->>FollowUp_agent: PrepareRepositories (inCloud, maxRepositories, orderedLanes, repositoryRecords)
  FollowUp_agent-->>FollowUp: PrepareRepositories_rounds, repositoryRecord, repositoryRecords
  FollowUp->>FollowUp_agent: PlanLanes (lane-brief.md, laneBatchSize, laneBriefTemplate, orderedLanes, repositoryRecords, sessionBranch, skillFolder)
  FollowUp_agent-->>FollowUp: lane-brief.md, PlanLanes_rounds, laneBrief, lanePlans
  loop each item of vars.lanePlans
    FollowUp->>+RunLane: RunLanes spawns RunLane (repository, checkout, branchName, issues, notes, releaseMechanics, lanePrompt, laneBrief, lowerRepositories, processReadmeDoc, mergingDoc, preventionDoc, issueTrackerDoc, skillFolder, reviewerBrief, maxGatePasses, maxCiFixes, maxCheckRounds, maxVersionChecks, maxIssuesPerLane)
      RunLane->>Shared: WorkIssue writes merging/*.txt
      RunLane->>role_human: AskBranchName: asks askBranchName
      role_human-->>RunLane: answers askBranchName
      RunLane->>RunLane_agent: PrepareBranch (activeBranch, currentIssue, mergedPullRequest)
      RunLane_agent-->>RunLane: PrepareBranch_rounds, branchHead
      RunLane->>RunLane_agent: ListUnstarted (issueRecords, recordedIssues, unstartedReason)
      RunLane_agent-->>RunLane: ListUnstarted_rounds, issueRecords, recordedIssues, unstartedCommented
      RunLane->>RunLane_agent: HandBackVersion
      RunLane_agent-->>RunLane: HandBackVersion_rounds, lowerResultPaths, releaseResult, versionHeadSha, versionPullRequest
      RunLane->>RunLane_agent: FixIssue (activeBranch, currentIssue, filedIssues)
      RunLane_agent-->>RunLane: FixIssue_rounds, filedIssues, fixFiled, headSha, pullRequest, testsFirst
      RunLane->>Shared: LanesPublishResult writes lanes/*.md
      RunLane->>Shared: LanesPublishResult writes merging/*.txt
      RunLane->>RunLane_agent: AwaitLowerReleases (lowerRepositories, lowerResultPaths)
      RunLane_agent-->>RunLane: AwaitLowerReleases_rounds, endedRepositories
      Note over RunLane: LandPullRequest
      RunLane->>RunLane_agent: AwaitChecks (headSha, prKind, pullRequest, verdictDecision)
      RunLane_agent-->>RunLane: AwaitChecks_rounds, checkRuns, checkedHead, versionGate
      RunLane->>RunLane_agent: PrepareReview (review-request.md, currentIssue, gatePass, gateRecord, headSha, lastReviewedCommit, prKind, pullRequest)
      RunLane_agent-->>RunLane: review-request.md, PrepareReview_rounds
      RunLane->>RunLane_agent: HandleFailedChecks (checkRounds, checkRuns, ciFixes, filedIssues, headSha, prKind, pullRequest)
      RunLane_agent-->>RunLane: HandleFailedChecks_rounds, checkRounds, failingChecks, failureNote, filedIssues, fixFor, flakeFiled, leftOpenReason, priorHeadSha, versionGate
      RunLane->>RunLane_agent: ReviewChange (review-request.md, gatePass, headSha)
      RunLane_agent-->>RunLane: ReviewChange_rounds, findings, gatePass, lastReviewedCommit, reproduction, reproductionAsked
      RunLane->>RunLane_agent: ApplyFixes (activeBranch, ciFixes, failingChecks, failureNote, filedIssues, fixFor, gateRecord, judgedFindings, prFixes, prKind, priorHeadSha, pullRequest, verdictFixes)
      RunLane_agent-->>RunLane: ApplyFixes_rounds, appliedFixes, applyFiled, checkRounds, ciFixes, filedIssues, headSha, prFixes
      RunLane->>RunLane_agent: JudgeFindings (findings, headSha, pullRequest, reproduction, reproductionAsked)
      RunLane_agent-->>RunLane: JudgeFindings_rounds, judgedFindings, reproduceAsk, reproductionAsked
      RunLane->>RunLane_agent: ReproduceFix (review-request.md, findings, headSha, pullRequest, reproduceAsk)
      RunLane_agent-->>RunLane: ReproduceFix_rounds, reproduction
      RunLane->>RunLane_agent: SendVerdict (verdict.md, currentIssue, filedIssues, gatePass, gateRecord, headSha, judgedFindings, pullRequest)
      RunLane_agent-->>RunLane: verdict.md, SendVerdict_rounds, filedIssues, gateRecord, verdictDecision, verdictFiled, verdictFixes
      Note over RunLane: again: HandleFailedChecks —flakeRerun→ AwaitChecks
      Note over RunLane: again: ApplyFixes —fixesPushed→ AwaitChecks
      Note over RunLane: again: ReproduceFix —reproductionReported→ JudgeFindings
      Note over RunLane: again: RouteVerdict —mergeAfterFix→ ApplyFixes
      Note over RunLane: again: RouteVerdict —reverifyAsked→ ApplyFixes
      RunLane->>Shared: LanesMarkMergeReady writes merging/*.txt
      RunLane->>RunLane_agent: LeavePullRequestOpen (activeBranch, blockedBranches, currentIssue, failingChecks, gateRecord, issueRecords, leftOpenReason, pullRequest, recordedIssues)
      RunLane_agent-->>RunLane: LeavePullRequestOpen_rounds, blockedBranches, branchOpen, issueRecords, openComment, recordedIssues
      RunLane->>RunLane_agent: CheckNewPackage (headSha, pullRequest)
      RunLane_agent-->>RunLane: CheckNewPackage_rounds, packages
      RunLane->>RunLane_agent: MergePullRequest (merge-turn.txt, currentIssue, fixedFindings, gateRecord, headSha, issueRecords, lowerRepositories, prFixes, pullRequest, recordedIssues)
      RunLane_agent-->>RunLane: MergePullRequest_rounds, fixedFindings, issueClosed, issueRecords, mergedHeadSha, mergedPullRequest, recordPosted, recordedIssues
      RunLane->>RunLane_agent: CommentFirstPublish (packages, pullRequest)
      RunLane_agent-->>RunLane: CommentFirstPublish_rounds, firstPublishComment, releaseResult
      RunLane->>RunLane_agent: MergeVersionPullRequest (fixedFindings, gateRecord, headSha, prFixes, pullRequest)
      RunLane_agent-->>RunLane: MergeVersionPullRequest_rounds, fixedFindings, notFoundPackages, publishError, publishRuns, versionChecks, versionMergeCommit, versionMergedHead, versionRecordPosted
      RunLane->>RunLane_agent: AwaitPublish (packages, versionMergeCommit)
      RunLane_agent-->>RunLane: AwaitPublish_rounds, notFoundPackages, publishConclusion, publishError
      RunLane->>RunLane_agent: ConfirmVersions (packages, versionChecks)
      RunLane_agent-->>RunLane: ConfirmVersions_rounds, missingVersions, releaseResult, servedVersions, versionChecks
      RunLane->>RunLane_agent: CommentTrustedPublisher (notFoundPackages, publishError, pullRequest)
      RunLane_agent-->>RunLane: CommentTrustedPublisher_rounds, releaseResult, trustComment
      RunLane->>RunLane_agent: HandleFailedPublish (filedIssues, publishError, publishRuns, pullRequest, versionMergeCommit)
      RunLane_agent-->>RunLane: HandleFailedPublish_rounds, filedIssues, publishComment, publishFlakeFiled, publishRuns, releaseResult
      RunLane->>RunLane_agent: AwaitRegistry
      RunLane_agent-->>RunLane: AwaitRegistry_rounds, waitedSeconds
      RunLane->>RunLane_agent: CommentMissingVersions (missingVersions, pullRequest)
      RunLane_agent-->>RunLane: CommentMissingVersions_rounds, missingComment, releaseResult
      Note over RunLane: again: AskBranchName —branchNamed→ WorkIssue
      Note over RunLane: again: AskBranchName —declined→ ListUnstarted
      Note over RunLane: again: PrepareBranch —failed→ LanesPublishResult
      Note over RunLane: again: PrepareBranch —timedOut→ LanesPublishResult
      Note over RunLane: again: ListUnstarted —unstartedListed→ HandBackVersion
      Note over RunLane: again: ListUnstarted —checkFailed→ LanesPublishResult
      Note over RunLane: again: ListUnstarted —failed→ LanesPublishResult
      Note over RunLane: again: ListUnstarted —timedOut→ LanesPublishResult
      Note over RunLane: again: HandBackVersion —noVersionPullRequest→ LanesPublishResult
      Note over RunLane: again: HandBackVersion —checkFailed→ LanesPublishResult
      Note over RunLane: again: HandBackVersion —failed→ LanesPublishResult
      Note over RunLane: again: HandBackVersion —timedOut→ LanesPublishResult
      Note over RunLane: again: FixIssue —checkFailed→ LanesPublishResult
      Note over RunLane: again: FixIssue —failed→ LanesPublishResult
      Note over RunLane: again: FixIssue —timedOut→ LanesPublishResult
      Note over RunLane: again: AwaitLowerReleases —checkFailed→ LanesPublishResult
      Note over RunLane: again: AwaitLowerReleases —failed→ LanesPublishResult
      Note over RunLane: again: AwaitLowerReleases —timedOut→ LanesPublishResult
      Note over RunLane: again: LandPullRequest —versionCleared→ GateVersionPullRequest
      Note over RunLane: again: LandPullRequest —versionLeftOpen→ GateVersionPullRequest
      Note over RunLane: again: LandPullRequest —checkFailed→ LanesPublishResult
      Note over RunLane: again: LandPullRequest —failed→ LanesPublishResult
      Note over RunLane: again: LandPullRequest —timedOut→ LanesPublishResult
      Note over RunLane: again: GateVersionPullRequest —versionSubmitted→ LandPullRequest
      Note over RunLane: again: GateVersionPullRequest —releaseWaitingOnHuman→ LanesPublishResult
      Note over RunLane: again: LeavePullRequestOpen —waitingOnHuman→ WorkIssue
      Note over RunLane: again: LeavePullRequestOpen —checkFailed→ LanesPublishResult
      Note over RunLane: again: LeavePullRequestOpen —failed→ LanesPublishResult
      Note over RunLane: again: LeavePullRequestOpen —timedOut→ LanesPublishResult
      Note over RunLane: again: CheckNewPackage —checkFailed→ LanesPublishResult
      Note over RunLane: again: CheckNewPackage —failed→ LanesPublishResult
      Note over RunLane: again: CheckNewPackage —timedOut→ LanesPublishResult
      Note over RunLane: again: MergePullRequest —mergedAndClosed→ WorkIssue
      Note over RunLane: again: MergePullRequest —checkFailed→ LanesPublishResult
      Note over RunLane: again: MergePullRequest —failed→ LanesPublishResult
      Note over RunLane: again: MergePullRequest —timedOut→ LanesPublishResult
      Note over RunLane: again: CommentFirstPublish —releaseWaitingOnHuman→ LanesPublishResult
      Note over RunLane: again: CommentFirstPublish —checkFailed→ LanesPublishResult
      Note over RunLane: again: CommentFirstPublish —failed→ LanesPublishResult
      Note over RunLane: again: CommentFirstPublish —timedOut→ LanesPublishResult
      Note over RunLane: again: MergeVersionPullRequest —checkFailed→ LanesPublishResult
      Note over RunLane: again: MergeVersionPullRequest —failed→ LanesPublishResult
      Note over RunLane: again: MergeVersionPullRequest —timedOut→ LanesPublishResult
      Note over RunLane: again: AwaitPublish —checkFailed→ LanesPublishResult
      Note over RunLane: again: AwaitPublish —failed→ LanesPublishResult
      Note over RunLane: again: AwaitPublish —timedOut→ LanesPublishResult
      Note over RunLane: again: ConfirmVersions —released→ LanesPublishResult
      Note over RunLane: again: ConfirmVersions —checkFailed→ LanesPublishResult
      Note over RunLane: again: ConfirmVersions —failed→ LanesPublishResult
      Note over RunLane: again: ConfirmVersions —timedOut→ LanesPublishResult
      Note over RunLane: again: CommentTrustedPublisher —releaseWaitingOnHuman→ LanesPublishResult
      Note over RunLane: again: CommentTrustedPublisher —checkFailed→ LanesPublishResult
      Note over RunLane: again: CommentTrustedPublisher —failed→ LanesPublishResult
      Note over RunLane: again: CommentTrustedPublisher —timedOut→ LanesPublishResult
      Note over RunLane: again: HandleFailedPublish —publishRerun→ AwaitPublish
      Note over RunLane: again: HandleFailedPublish —releaseWaitingOnHuman→ LanesPublishResult
      Note over RunLane: again: HandleFailedPublish —checkFailed→ LanesPublishResult
      Note over RunLane: again: HandleFailedPublish —failed→ LanesPublishResult
      Note over RunLane: again: HandleFailedPublish —timedOut→ LanesPublishResult
      Note over RunLane: again: AwaitRegistry —registryWaitPassed→ ConfirmVersions
      Note over RunLane: again: AwaitRegistry —checkFailed→ LanesPublishResult
      Note over RunLane: again: AwaitRegistry —failed→ LanesPublishResult
      Note over RunLane: again: AwaitRegistry —timedOut→ LanesPublishResult
      Note over RunLane: again: CommentMissingVersions —releaseWaitingOnHuman→ LanesPublishResult
      Note over RunLane: again: CommentMissingVersions —checkFailed→ LanesPublishResult
      Note over RunLane: again: CommentMissingVersions —failed→ LanesPublishResult
      Note over RunLane: again: CommentMissingVersions —timedOut→ LanesPublishResult
    RunLane-->>-FollowUp: laneDone (RunLanes joins)
  end
  Shared-->>FollowUp: ComposeLaneResults reads lanes/*.md
  Note over FollowUp: again: AskBriefFiles —briefsProvided→ CheckBriefs
  Note over FollowUp: HandOff
  FollowUp->>FollowUp_agent: CheckpointRoot (progress-comment.md, handoffsDoc, issueTrackerDoc, laneResults, missingBriefs, orderedLanes, rootTicket, setAsideIssues)
  FollowUp_agent-->>FollowUp: progress-comment.md, CheckpointRoot_rounds, checkpointUrl, unheld, waitingList, wayfinder
  FollowUp->>FollowUp_agent: ReportToHuman (report.md, laneResults, missingBriefs, notePath, orderedLanes, rootPullRequest, rootTicket, setAsideIssues, waitingList)
  FollowUp_agent-->>FollowUp: report.md, ReportToHuman_rounds
  FollowUp->>FollowUp_agent: WriteNote (handoffs/handoff-note.md, progress-comment.md, handoffsDoc, laneResults, rootTicket, setAsideIssues, unheld, waitingList)
  FollowUp_agent-->>FollowUp: handoffs/handoff-note.md, WriteNote_rounds, noteCommit, noteLink, noteLinkUrl, notePath, rootPullRequest
  FollowUp->>FollowUp_agent: LabelRoot (rootTicket)
  FollowUp_agent-->>FollowUp: LabelRoot_rounds, rootLabels
  FollowUp->>FollowUp_agent: CommentWayfinder (rootTicket, waitingList)
  FollowUp_agent-->>FollowUp: CommentWayfinder_rounds, wayfinderComment, wayfinderCommentUrl
  Note over FollowUp: again: WriteNote —noteLinked→ DecideLabel
  Note over FollowUp: again: DecideLabel —nothingWaiting→ ReportToHuman
  Note over FollowUp: again: LabelRoot —labelled→ ReportToHuman
  Note over FollowUp: again: CommentWayfinder —commented→ ReportToHuman
```

```mermaid
%% PrepareRepository
sequenceDiagram
  participant PrepareRepository as PrepareRepository
  participant PrepareRepository_agent as PrepareRepository agent
  participant Shared as Run's shared data
  PrepareRepository->>PrepareRepository_agent: CheckoutRepository
  PrepareRepository_agent-->>PrepareRepository: CheckoutRepository_rounds, checkout, deferredBugs, registered, releaseMechanics
  PrepareRepository->>Shared: PublishRepository writes repositories/*.md
```

## Library

Tables only: 54 table leaves, 92 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier (`byTier`) | by effort (`byEffort`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FollowUp | 20 | 31 | 3 | 2 | 2 | small 5, normal 6 | low 4, medium 7 |
| IntakeIssueCheck | 2 | 4 | 0 | 0 | 1 | normal 1 | medium 1 |
| RunLane | 32 | 57 | 5 | 0 | 5 | small 15, big 4, normal 5 | medium 9, high 5, low 10 |

**`PrepareRepository` is not wired in.** `processes/PrepareRepository/` is in the export, but no state spawns it, and `logs/size.json` and the run's `processes` variable do not list it. `FollowUp/PrepareRepositories` does that step itself as an agent state. Decide whether to spawn it from there or delete it.

## Departures

None: the tables express the whole source.

`logs/residue.json` records no entry. This was not verified by the failed check.

## Next step

First settle the two `ERROR` entries above and run the static check on `processes/` until it completes with no error. Then run the library with the real agents on a real input (`logs/coverage.json` lists 36 agent states).

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/summary.txt`
- `logs/contested.json`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`
- `processes/FollowUp/process.fsm.json`
- `processes/FollowUp/process.json`
- `processes/FollowUp/prompts/CheckBriefs.md`
- `processes/FollowUp/prompts/CheckpointRoot.md`
- `processes/FollowUp/prompts/ClaimIssues.md`
- `processes/FollowUp/prompts/CollectIssues.md`
- `processes/FollowUp/prompts/CommentWayfinder.md`
- `processes/FollowUp/prompts/LabelRoot.md`
- `processes/FollowUp/prompts/OrderLanes.md`
- `processes/FollowUp/prompts/PlanLanes.md`
- `processes/FollowUp/prompts/PrepareRepositories.md`
- `processes/FollowUp/prompts/ReportToHuman.md`
- `processes/FollowUp/prompts/WriteNote.md`
- `processes/IntakeIssueCheck/process.fsm.json`
- `processes/IntakeIssueCheck/process.json`
- `processes/IntakeIssueCheck/prompts/IntakeInspectIssue.md`
- `processes/PrepareRepository/process.fsm.json`
- `processes/PrepareRepository/process.json`
- `processes/PrepareRepository/prompts/CheckoutRepository.md`
- `processes/RunLane/process.fsm.json`
- `processes/RunLane/process.json`
- `processes/RunLane/prompts/ApplyFixes.md`
- `processes/RunLane/prompts/AwaitChecks.md`
- `processes/RunLane/prompts/AwaitLowerReleases.md`
- `processes/RunLane/prompts/AwaitPublish.md`
- `processes/RunLane/prompts/AwaitRegistry.md`
- `processes/RunLane/prompts/CheckNewPackage.md`
- `processes/RunLane/prompts/CommentFirstPublish.md`
- `processes/RunLane/prompts/CommentMissingVersions.md`
- `processes/RunLane/prompts/CommentTrustedPublisher.md`
- `processes/RunLane/prompts/ConfirmVersions.md`
- `processes/RunLane/prompts/FixIssue.md`
- `processes/RunLane/prompts/HandBackVersion.md`
- `processes/RunLane/prompts/HandleFailedChecks.md`
- `processes/RunLane/prompts/HandleFailedPublish.md`
- `processes/RunLane/prompts/JudgeFindings.md`
- `processes/RunLane/prompts/LeavePullRequestOpen.md`
- `processes/RunLane/prompts/ListUnstarted.md`
- `processes/RunLane/prompts/MergePullRequest.md`
- `processes/RunLane/prompts/MergeVersionPullRequest.md`
- `processes/RunLane/prompts/PrepareBranch.md`
- `processes/RunLane/prompts/PrepareReview.md`
- `processes/RunLane/prompts/ReproduceFix.md`
- `processes/RunLane/prompts/ReviewChange.md`
- `processes/RunLane/prompts/SendVerdict.md`
