# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (6036 lines) into 144 files (44310 lines). 70 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Gate, Lane, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: Collect.noneFound "The session found no follow-up in the request and said why." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Followup/process.fsm.json: CommitNote.noteRefused "The session could not commit the note and said why." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Gate/process.fsm.json: ApplyFixes.notFixable "The lane could not make a fix and said what the human must do." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Lane/process.fsm.json: MergeIssue.mergeHeld "The lane did not merge and said which condition failed." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Release/process.fsm.json: MergeVersion.versionHeld "The session did not merge and said which condition failed." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 66 pairs, 20 covering routes; Gate 25 pairs, 8 covering routes; Lane 51 pairs, 17 covering routes; Release 53 pairs, 15 covering routes; 37 ms)
RULE  NO CASE     Gate/Passes/ApplyFixes: fixedAgain: no case makes its rule hold (when outputs.event == "fixedAgain" && has(outputs.head) && trim(outputs.head) != "" && has(outputs.fixCi) && trim(outputs.fix); it reads outputs.head, outputs.fixCi, outputs.fixFiled, vars.reviewedHead, params.firstHead together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/ApplyFixes: no output of its agent takes fixedAgain (schema-minimal, its stand-in rows, built from its rule))
cases: 1 finding(s) (82 table leaves, 45484 cases, 64 from cases.json; 7207 ms)
  unreached Gate/Passes/ApplyFixes: rule 2 (fixedAgain) never holds in 3330 cases
  paths-needed: 67 crossings, 51 covered, 16 no path checks; keep 7 of 71 paths: collect-none-found, commit-note-revised, gate-judge-passes-spent-elsewhere, real-resolved, release-await-publish-job-failed-elsewhere, release-await-publish-trust-missing-elsewhere, release-comment-first-publish-revise-elsewhere
  NEEDED      Followup: parameter branch of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter home of Lane (Lanes → Lane/RunGate): no path checks it where it is used
  NEEDED      Followup: parameter laneBrief of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter home of Release (ReleaseOne → Release/RunGate): no path checks it where it is used
  NEEDED      Gate: var humanSteps (Judge, ApplyFixes, ReviewStopped, JudgeStopped, ApplyFixesStopped → RecordWaiting): no path checks it where it is used
  NEEDED      Gate: var decision (Judge → AfterFix): no path checks it where it is used
  NEEDED      Gate: var acceptedHead (ApplyFixes → ApplyFixesStopped): no path checks it where it is used
  NEEDED      Gate: var fixFiled (ApplyFixes, ApplyFixesStopped → ApplyFixesStopped, RecordCleared, RecordWaiting): no path checks it where it is used
  NEEDED      Lane: var usedBranches (OpenLane, AskBranch → AskBranch): no path checks it where it is used
  NEEDED      Lane: var acceptedPr (FixIssue → FixIssueStopped): no path checks it where it is used
  NEEDED      Lane: var headSha (FixIssue → RunGate): no path checks it where it is used
  NEEDED      Lane: parameter subject of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used
  NEEDED      Lane: parameter pr of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used
  NEEDED      Release: var versionHead (FindVersionPr → RunGate): no path checks it where it is used
  NEEDED      Release: parameter subject of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used
  NEEDED      Release: parameter pr of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used
  branches: 18 decision branches, 15 taken by a path
  BRANCH      Followup/NextRelease:repositoryLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:reverify: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:fixSuffices: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       checkpoint-failed (waitingOnHuman)
PASS       checkpoint-revised (resolved)
PASS       checkpoint-stopped (waitingOnHuman)
PASS       collect-failed (stopped)
PASS       collect-none-found (nothingToDo)
PASS       collect-revised-merge-issue-resolved (resolved)
PASS       commit-note-failed (waitingOnHuman)
PASS       commit-note-note-refused (waitingOnHuman)
PASS       commit-note-revised (resolved)
PASS       commit-note-stopped (waitingOnHuman)
PASS       draft-handoff-check-failed (waitingOnHuman)
PASS       draft-handoff-failed (waitingOnHuman)
PASS       gate-after-fix-fix-suffices-elsewhere (waitingOnHuman)
PASS       gate-apply-fixes-revise-elsewhere (waitingOnHuman)
PASS       gate-apply-fixes-stopped-apply-fixes-stopped-elsewhere (waitingOnHuman)
PASS       gate-judge-critical-fix-asked-twice-elsewhere (waitingOnHuman)
PASS       gate-judge-fix-asked-elsewhere (waitingOnHuman)
PASS       gate-judge-passes-spent-elsewhere (waitingOnHuman)
PASS       gate-judge-revise (resolved)
PASS       gate-judge-stopped-judge-stopped-elsewhere (waitingOnHuman)
PASS       gate-review-revise (resolved)
PASS       gate-review-stopped-review-stopped-elsewhere (waitingOnHuman)
PASS       judge-note-failed (waitingOnHuman)
PASS       judge-note-stopped (waitingOnHuman)
PASS       lane-ask-branch-branch-declined-elsewhere (waitingOnHuman)
PASS       lane-branch-blocked-branch-free-twice-elsewhere (waitingOnHuman)
PASS       lane-claim-revise (resolved)
PASS       lane-claim-stopped-claim-stopped-elsewhere (waitingOnHuman)
PASS       lane-comment-rest-revise-elsewhere (waitingOnHuman)
PASS       lane-comment-rest-stopped-comment-rest-stopped-elsewhere (waitingOnHuman)
PASS       lane-fix-issue-revise (resolved)
PASS       lane-fix-issue-stopped-fix-issue-stopped-twice-elsewhere (waitingOnHuman)
PASS       lane-merge-issue-merge-held-twice-elsewhere (waitingOnHuman)
PASS       lane-merge-issue-merged-twice (resolved)
PASS       lane-merge-issue-revise (resolved)
PASS       lane-merge-issue-stopped-merge-issue-stopped-twice-elsewhere (waitingOnHuman)
PASS       lane-post-waiting-revise-elsewhere (waitingOnHuman)
PASS       lane-post-waiting-stopped-post-waiting-stopped-twice-elsewhere (waitingOnHuman)
PASS       lane-prepare-revise (resolved)
PASS       lane-prepare-stopped-prepare-stopped-elsewhere (waitingOnHuman)
PASS       lanes-lane-waiting (waitingOnHuman)
PASS       link-note-failed (waitingOnHuman)
PASS       link-note-note-linked (resolved)
PASS       link-note-stopped (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       release-await-publish-job-failed-elsewhere (waitingOnHuman)
PASS       release-await-publish-revise (resolved)
PASS       release-await-publish-stopped-await-publish-stopped-elsewhere (waitingOnHuman)
PASS       release-await-publish-trust-missing-elsewhere (waitingOnHuman)
PASS       release-comment-first-publish-revise-elsewhere (waitingOnHuman)
PASS       release-comment-first-publish-stopped-comment-first-publish-stopped-elsewhere (waitingOnHuman)
PASS       release-comment-trust-revise-elsewhere (waitingOnHuman)
PASS       release-comment-trust-stopped-comment-trust-stopped-elsewhere (waitingOnHuman)
PASS       release-comment-waiting-revise-elsewhere (waitingOnHuman)
PASS       release-comment-waiting-stopped-comment-waiting-stopped-elsewhere (waitingOnHuman)
PASS       release-confirm-versions-not-served-elsewhere (waitingOnHuman)
PASS       release-confirm-versions-revise (resolved)
PASS       release-confirm-versions-stopped-confirm-versions-stopped-elsewhere (waitingOnHuman)
PASS       release-find-version-pr-revise (resolved)
PASS       release-find-version-pr-stopped-find-version-pr-stopped-elsewhere (waitingOnHuman)
PASS       release-first-publish-all-known (resolved)
PASS       release-first-publish-brand-new-elsewhere (waitingOnHuman)
PASS       release-merge-version-revise (resolved)
PASS       release-merge-version-stopped-merge-version-stopped-elsewhere (waitingOnHuman)
PASS       release-merge-version-version-held-elsewhere (waitingOnHuman)
PASS       release-one-release-waiting (waitingOnHuman)
PASS       resolved (resolved)
PASS       stopped (stopped)
PASS       write-lane-brief-check-failed (stopped)
PASS       write-lane-brief-failed (stopped)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Followup/Collect: no generated path sends severalCollected (a path made for it stops: NextRelease sends repositoryLeft, not allReleased): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/NextRelease: no generated path sends repositoryLeft (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/MarkTicket: no generated path sends wayfinderCommented (a path made for it stops: WaitingLeft sends listEmpty, not listOpen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Followup/MarkTicketStopped (no generated path sends markTicketStopped)
COVER   Followup/LanesChildFailed: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/ReleaseOneChildFailed: no generated path sends releaseOneChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/RunGateChildFailed: no generated path sends runGateChildFailed (a path made for it stops: Lanes: Lane never sends RunGateChildFailed:runGateChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Release/RunGateChildFailed (no generated path sends runGateChildFailed)
COVER   Release/FindVersionPr: no generated path sends dependencyHeld (a path made for it stops: ReleaseOne: Release never sends FindVersionPr:dependencyHeld): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Followup/ReportNothing: nothingReported → the end nothingToDo: sent as nothingToDo
EVENT   Followup/HowItEnds: humanNeeded → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/HowItEnds: nothingOpen → the end resolved: sent as resolved
EVENT   Followup/ReportStopped: stopReported → the end stopped: sent as stopped
EVENT   Lane/AnythingLeft: nothingLeft → the end handedBack: sent as handedBack
EVENT   Lane/AnythingLeft: humanLeft → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Gate/RecordCleared: clearedRecorded → the end cleared: sent as cleared
EVENT   Gate/RecordWaiting: waitingRecorded → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Release/RecordRelease: releaseRecorded → the end released: sent as released
EVENT   Release/RecordWaiting: waitingRecorded → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Release/RecordNothing: nothingRecorded → the end nothingToRelease: sent as nothingToRelease
```

## Acceptance criteria nothing proves

- `Lane/WorkIssue`: The issue is merged at the cleared head, set aside, or commented as waiting on the human.

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | Followup | 3 | 2 | 0 |
| 1 | Gate | 2 | 1 | 0 |
| 1 | Lane | 2 | 2 | 0 |
| 1 | Release | 3 | 2 | 0 |
| 1 | contracts | 10 | 1 | 0 |
| 2 | Followup | 1 | 0 | 0 |
| 2 | Gate | 1 | 0 | 0 |
| 2 | Lane | 0 | 0 | 0 |
| 2 | Release | 1 | 0 | 0 |
| 2 | contracts | 6 | 0 | 0 |

Sent to the writer:

- high `Followup/DraftHandoff`: Issues set aside at Collect drop out of the report. DraftHandoff reads setAside, but its prompt gives handoff.md only four sections (lane issues, gate findings, issues filed, waiting list) and a table for lane issues only, with no column for what became of an issue. The check does not look at setAside either. TellHuman then writes report.md from handoff.md and uses records.md, which does hold the set-aside list, only when handoff.md lacks its waiting heading. So a normal run with a set-aside issue ends resolved or waitingOnHuman with a report that never names it or its reason. (it says: "Each issue is merged and closed, waiting on the human with the steps to take, or set aside with a reason; report.md says which.") Suggested: Have DraftHandoff write a set-aside section (before Waiting on human) with each ref and reason and a state for each lane issue, and check every setAside ref; or have TellHuman append vars.setAside to report.md.
- medium `Followup/TellHuman`: When DraftHandoff runs out of rounds, the draft the check refused can still be in handoff.md. TellHuman uses it whenever it contains "## Waiting on human", and falls back to records.md only when that heading is missing. A draft refused for missing issue rows, or for saying "Nothing." while waitingOpen is true, thus becomes the report, and the complete records with their waiting lines are left out. (it says: "The report leads with what is blocked on the human.") Suggested: Use handoff.md in TellHuman only when DraftHandoff passed its check (for example a flag set on drafted), otherwise write records.md.
- low `Followup/Collect`: nothingLeft accepts an empty candidates list, because all() over an empty list is true. When the root ticket links no follow-ups, or the session could not read them, the run ends nothingToDo with a report that says only "No issue to work." and gives no reason. (it says: "Every issue named was set aside, each with its reason.") Suggested: Require at least one candidate for nothingLeft, or have the session return why none was found and write that in ReportNothing.
- medium `Gate/ApplyFixes`: The `fixed` check only compares the returned head with params.firstHead, though the state promises CI green on a new head commit. After a critical fix and a second review, the lane can return the head of the first fix again and pass. If the second verdict was `merge after fix`, AfterFix then clears that unchanged head with the requested fixes missing; the state is not given the last reviewed head either. Suggested: Require `outputs.head != vars.reviewedHead` instead of only `!= params.firstHead`, and give ApplyFixes reviewedHead as an input.
- medium `Gate/RecordWaiting`: RecordWaiting writes only the title, `Steps:` and the verdict, with no `Head:` line, and it does not take head or firstHead as inputs. On every waiting route the exported gates file lacks the head the contract promises. After a fix was pushed, the human cannot tell from it which commit the gate last stood at, and a reader of that line finds nothing. (it says: "The gate's decision on one pull request: the head on a line `Head: <sha>`, and the verdict with the record to post.") Suggested: Add head and firstHead to RecordWaiting's inputs and write the same `Head: <sha>` line as RecordCleared, keeping the title that says it is held for the human.
- high `Lane/WorkIssue/FixIssue`: `humanMustAct` always sets `prOpen` to false, even when the answer returns a `pr`. The agent opens the pull request before it waits for CI, so it can find only then, or in a second round, that a human must act, with the pull request already open. BranchBlocked then says `branchFree`, AskBranch is skipped, and the next issue's FixIssue is told the previous pull request has merged and restarts and force-pushes the same branch over the open one. (it says: "Work went on past an open pull request only on another branch name the human gave.") Suggested: On `humanMustAct` set `prOpen` to true when a pull request was returned (`has(outputs.pr) && outputs.pr > 0`) or accepted before, and tell the agent to return `pr` whenever one is already open.
- low `Lane/WorkIssue/PostWaitingStopped`: The row always gives `none` as the issues filed, even after FixIssue handed back a pull request with issues in `filed` and the gate or the merge then held it. The lane record then says no issue was filed when some were. PostWaiting's row says `see the issue` instead, but PostWaiting is not given `filed`, so its comment need not name them either. Suggested: Write `vars.filed` in the row when it is set, in both PostWaitingStopped and PostWaiting, and `none` only otherwise.
- high `Release/CommentWaitingStopped`: When CommentWaiting fails (always likely after FindVersionPrStopped, which gives it versionPr 0), releaseState is set only to "settle the version pull request of <repo>; CommentWaiting could not comment on it: <reason>". `trouble` is not read here nor in RecordWaiting, so the run ends waitingOnHuman with a record that lacks the known reason and steps, such as the held dependency, the failed publish job or the unserved versions. (it says: "The release needs the human; the record gives the steps.") Suggested: Take `trouble` (and versionPr) as inputs of CommentWaitingStopped and put them in releaseState.
- medium `Release/CommentTrustStopped`: When CommentTrust gives no accepted result, releaseState says only to settle the version pull request, though blockedPackage is known and the pull request is already merged. The record then names neither the package without a trusted publisher nor the publish job to re-run. CommentFirstPublishStopped has the same gap: it omits newPackages and that a first publish is needed. (it says: "The record says that the versions are served, that there was nothing to release, or what the human must do.") Suggested: Put blockedPackage with the npm trust and re-run steps in CommentTrustStopped's releaseState, and newPackages with the first publish in CommentFirstPublishStopped's.
- low `Release/AwaitPublishStopped`: The state sets releaseFiled to an empty string because AwaitPublish gave no accepted result, and RecordWaiting turns the empty string into "Issues filed: none". AwaitPublish may already have filed a flake or defect issue before it stopped, so the record states that none was filed when this is not known. Suggested: Set releaseFiled to a text such as "not known: AwaitPublish stopped; look in the tracker" instead of an empty string.
- high `Gate`: No criterion carries the judging rules: newly granted authority is class d, a test off the production path is not evidence, and a fail-open note is upgraded to high. 'The session judged every finding' is met by any judgement, so a run could clear a newly opened hole and still keep its contract. (it says: "A change that newly grants authority to requests that did not have it is class d. That holds even when no data loss is shown") Suggested: Add a criterion: findings are judged by the rubric, with newly granted authority as class d, fail-open notes raised to high, and a fix accepted only on evidence through the production path; each finding is recorded with its judged severity and reason.
- high `Gate`: Nothing promises that a critical fix is re-verified, that passes stop at three, or that a pull request with an open critical finding is not cleared. The waitingOnHuman end does not say when it applies, so a gate could clear an unverified critical fix or loop on. (it says: "re-verify after a critical fix (at most three passes), or Waiting on human") Suggested: Add a criterion: a critical fix is re-verified on the fix diff before clearing, with at most three passes, and a critical finding still open after the third ends in waitingOnHuman.
- high `Lane`: The merge criterion applies only 'when the gate cleared the pull request'. A pull request merged although the gate did not clear it falls outside every criterion, so the worst breach of the gate would go unchecked. (it says: "The **gate** is the merge gate, which **you** run for every pull request") Suggested: Say without a condition: no issue's pull request was merged unless the gate cleared it, and then only at the head it cleared.
- high `Lane`: The criteria only ask that an issue is recorded as merged or waiting. None promises that the gate record was posted on the pull request, that a merged issue was closed, or that an issue left waiting carries its own Waiting on human comment with the exact steps. With a bare list of issues, that comment is the only trace on GitHub. (it says: "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue.") Suggested: Add criteria: every merged pull request carries its gate record and its issue is closed; every issue left waiting carries a 'Waiting on human' comment with the exact steps.
- high `Release`: The rules for a brand-new package and for a 404 on an existing one are in no contract. A run could merge a version pull request whose publish must 404, or change code for a missing trusted publisher, and still keep the contract by recording 'waiting on the human'. (it says: "Leave the version pull request that would release it open, because its publish would 404.") Suggested: Add criteria: a version pull request that would first-publish a package stays open with a 'Waiting on human: first publish of <package>' comment and the repository's steps; a 404 for an existing package yields a comment with the `npm trust github` commands and 're-run the failed publish job', with no code change.
- high `Followup`: The criterion speaks of an 'ordered lane' but states neither the order nor the checks before it. Issues that are closed, claimed by someone else or duplicates could be worked, and features could go before bugs, with nobody to notice; Lane only promises to keep the order it is given. (it says: "it has no live claim;") Suggested: Say that only open, unclaimed, non-duplicate issues enter a lane, each claimed by the session, ordered bugs before features, then an issue before those that build on it, then by number.
- high `Followup`: The hand-off is promised only as a Progress comment with a table. The Waiting on human lines on the root ticket, its `ready-for-human` label (or a comment instead on a Wayfinder ticket), and the handoff note when the issues cannot hold what is left are in no contract. A run can end waitingOnHuman with a root ticket that does not show it. (it says: "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead;") Suggested: Add criteria for a named root ticket: it carries the Waiting on human lines and, when any exist, the `ready-for-human` label (a Wayfinder ticket the comment instead); a handoff note is committed and linked there only when the issues cannot hold what is left.
- medium `Lane`: The handling of the branch is not promised beyond asking for another name. Nothing says that the branch is restarted only after the previous pull request merged, so a lane could force-push over an open pull request and lose its work. (it says: "never restart the branch over an open pull request") Suggested: Add a criterion: the branch was restarted from origin/main only after its previous pull request had merged, and never over an open one.
- medium `Lane`: No contract carries the rules for problems found along the way: out-of-scope problems become new issues after a duplicate check, and flakes are filed with only the failed jobs re-run. Nor is the hand-off of the issues filed promised, so such problems could ride along in an unrelated pull request or be lost. (it says: "They never ride along in an unrelated pull request.") Suggested: Add a criterion: every out-of-scope problem and CI flake found was filed in the project's tracker after a duplicate check, none was fixed in an unrelated pull request, and the lane's record lists the issues filed for the report.
- medium `Release`: What happens when publishing fails for another reason, or npm does not serve a version after a green job, is settled in the answers but in no contract. The record could just say it waits on the human, without the evidence, or after an improvised fix to the release path. (it says: "If it still fails or the version is still not served, it waits on the human with what was found (job log, error, versions expected and served). Do not improvise a fix to the release path in the session.") Suggested: Add a criterion: any other publish failure, or a version still not served after a re-check, waits on the human with the job log, the error and the versions expected and served, with no release-path fix made and a real code defect filed as an issue.
- low `Followup/TellHuman`: The new fallback for a refused draft chooses its lead text by waitingOpen, but the only route with draftAccepted false goes through DraftHandoffStopped, which always sets waitingOpen to true. So "Nothing in the lanes or the releases." can never be written. When every lane and release settled and only the draft failed, the report tells the human to see the lines `Waiting on human:` below, and records.md holds none. (it says: "The report leads with what is blocked on the human.") Suggested: In the fallback, test whether records.md contains `Waiting on human:` instead of testing vars.waitingOpen.
- medium `Gate/ApplyFixesStopped`: The new Head line is wrong when ApplyFixes stops after a push. If the lane pushes a fix whose CI stays red, its answers are refused and the rounds run out; ApplyFixesStopped then resets head to acceptedHead, or to "" on the first pass. RecordWaiting writes that older commit (firstHead on the first pass) as `Head:`, though its goal is to hold the head last pushed. Nothing in the record says a newer, unaccepted commit may be on the pull request. Suggested: In ApplyFixesStopped, have humanSteps say that Head is the last accepted commit and that the lane may have pushed newer, unaccepted commits, and word RecordWaiting's goal and outcome to match.
- low `Release/ConfirmVersionsStopped`: The state overwrites releaseFiled with "not known: ConfirmVersions stopped; look in the tracker", but on this route releaseFiled already holds what AwaitPublish filed, because jobGreen requires it. When AwaitPublish filed a flake issue and ConfirmVersions then stops, RecordWaiting writes "Issues filed: not known" and the known issue is lost from the record. Suggested: Read releaseFiled as an input of ConfirmVersionsStopped and keep it in the new text, e.g. vars.releaseFiled + "; ConfirmVersions stopped, so look in the tracker for any it filed".
- medium `Release`: The new criterion sends 'any other publish failure' to the human, with no exception for a flake. The answers settle that a flake is first handled by re-running only the failed jobs and filing it, and only a failure that remains waits on the human. A run that re-runs a flaky job and releases breaks the contract, while one that hands every flake to the human keeps it. (it says: "If the failure is a flake, re-run only the failed jobs and file the flake ('Along the way').") Suggested: Say that on a flaky publish failure only the failed jobs are re-run and the flake is filed in the project's tracker, and that a failure which remains after that, or any other, waits on the human with the evidence.
- medium `Release`: The rule that a first-publish version pull request stays open applies only when 'GitHub took the comment', and so does 'no code change' on a 404. If the comment was refused or never tried, the pull request could be merged into a publish that must 404, or code changed, and no criterion would apply. (it says: "Leave the version pull request that would release it open, because its publish would 404.") Suggested: Promise without the comment condition that a version pull request which would first publish a package stays open and that a 404 for an existing package brings no code change; keep 'GitHub took the comment' only for the comments.
- medium `Lane`: The branch criterion applies only when 'an issue was left waiting'. In a lane where every issue ends merged, a restart made while the previous pull request was still open, for example during its gate, falls outside it, so a force-push over an open pull request goes unchecked. (it says: "A lane restarts that branch from `origin/main` only after its previous pull request has **merged**.") Suggested: Apply the criterion whenever the lane worked more than one issue or restarted the branch, not only when an issue was left waiting.
- medium `Followup`: The lane's record now lists the issues filed along the way, but Followup does not promise to pass them on. Neither the report nor the handoff note is said to hold them, nor the gate findings fixed before merging. A run can keep every contract while the human never hears of the new issues. (it says: "every issue filed along the way;") Suggested: Say that the report, and the handoff note when one is written, hold the table of issue, pull request and release, the gate findings fixed before merging, every issue filed along the way and the numbered Waiting on human list.
- low `Followup`: The handoff note criterion says 'only when the issues cannot hold what is left', but its condition is that same case. It is never judged when the issues can hold what is left, so a needless note goes unnoticed. (it says: "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left") Suggested: Drop 'the issues cannot hold what is left' from the condition, and say that a note is committed in its subject's handoffs/ folder when the issues cannot hold what is left, and none is written otherwise.
- low `Lane`: The new criterion has CI flakes filed, but not how they are retried, which the last review also named. A lane could push an empty commit or add a retry inside a test to get CI green and still keep its contract. (it says: "Re-run only the failed jobs, and file the flake in the project's tracker; never retry inside a test or push an empty commit.") Suggested: Add to the flake criterion that only the failed jobs were re-run, with no retry added inside a test and no empty commit pushed.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Followup/CommitNote`: When nothing waited after the releases, handoff.md says "Nothing." under Waiting on human. If CommitNote then returns noteRefused, or Checkpoint, JudgeNote, CommitNote or LinkNote stops, waitingOpen becomes true but handoff.md is not updated. TellHuman writes the trouble line followed by "Nothing." under "# Blocked on you", and the run ends waitingOnHuman with no step listed. After noteRefused, MarkTicket is also told to take what waits from handoff.md, which says nothing waits, and it is not given trouble. (it says: "The run is done and report.md lists the steps the human must take.") Suggested: Turn a late trouble into a step for the human (what to do, not only what stopped), leave out the "Nothing." text in TellHuman when trouble is set, and give MarkTicket trouble as an input.
- medium `Followup/CommitNote`: CommitNote pushes the note to the session's root pull request and opens that pull request if there is none, but no state merges it or records it as waiting. With nothing else open the route is noteCommitted, noteLinked, listEmpty, resolved. The run says nothing is left for the human while a pull request it may have opened itself is still unmerged, and report.md names neither the note nor the pull request. (it says: "Nothing is left for the human: every lane issue is merged and closed or set aside, and what they changed is released.") Suggested: On noteCommitted, record the open root pull request as something waiting on the human (waitingOpen and a step in the report), or at least have TellHuman name noteUrl and its pull request.
- high `Gate/RecordCleared`: On the route Judge fixAsked -> ApplyFixes fixed -> AfterFix fixSuffices -> RecordCleared, the record is the verdict.md Judge wrote before the fix existed. Nobody updates its record rows or gate line afterwards, so they can only describe the reviewed head and a fix still to be made. The run writes `Head: <fixed sha>` above a record made for the earlier commit, and whoever merges posts a record that does not stand for the head being cleared. (it says: "A clearing names the head commit that may be merged, with the record to post.") Suggested: After a sufficient fix, have the record rows and gate line completed for the fixed head (by ApplyFixes, or a step before RecordCleared) and check that the record names that head.
- medium `Lane/WorkIssue/MergeIssueStopped`: MergeIssue can stop after the merge was made, for example when the issue does not read back as closed, the record's address fails the check, or the agent dies. MergeIssueStopped still sets `prOpen` to true, and PostWaiting records the pull request as `left open` and the issue as waiting. The lane record then denies a merge that is on main, and AskBranch tells the human that a merged pull request stays open and holds the remaining issues for a new branch name. (it says: "lanes/<repository>.md in the shared data says for each issue whether it is merged and closed, set aside or waiting on the human.") Suggested: After MergeIssue stops, read the pull request's real state back and set `prOpen` and the row from it, or at least record the state as unknown rather than left open.
- low `Lane/WorkIssue/FixIssueStopped`: FixIssueStopped sets `prOpen` to true whether or not a pull request was opened, and `pr` to 0 when none was accepted. When FixIssue fails before opening one, the row says `left open`, and AskBranch tells the human that the pull request of the issue stays open on the branch, though there is none. When one was opened but its answer was refused, its number is lost. Suggested: Keep the cautious branch block, but carry 'pull request unknown' separately, so that the row and the AskBranch message say the branch may hold an open pull request.
- high `Release/FindVersionPr`: There is no event for a version pull request whose CI is red. The prompt says to wait until CI is green and to return what CI says, but versionHandedBack refuses `red`, and neither other event fits. The lane therefore waits without a bound or is refused three times. FindVersionPrStopped then sets versionPr to 0 and trouble to "its answers did not pass the check", so CommentWaiting is told to comment on pull request 0 and the red CI, the real number and the steps are lost. (it says: "The release needs the human; the record gives the steps.") Suggested: Add an event for CI that is red (or not green within a bounded wait) that requires versionPr and a trouble naming the failing checks and the steps, routed to CommentWaiting; and have FindVersionPrStopped go straight to RecordWaiting with its trouble when no pull request number is known.
- medium `Release/VersionGate`: versions and newPackages are read once by FindVersionPr at the first head, but the gate it starts makes the fixes its review asks for and may clear a later head. Nothing reads them again before FirstPublish, MergeVersion or ConfirmVersions. If a fix changes a version or adds a package, a brand-new package can be merged without its first publish, and ConfirmVersions checks the old list, so `released` can be recorded without the actual new versions being confirmed. (it says: "npm serves the new versions.") Suggested: When the cleared head differs from versionHead, work out versions and newPackages again at the cleared head before FirstPublish.
- high `Lane`: The answers hold a higher-layer change, as well as a release, that needs an unreleased lower-layer version. Only Release promises this. Lane has no criterion for it, so a lane could merge a change that depends on a version npm does not serve. (it says: "a higher-layer change or release that needs the unreleased lower-layer version also waits on the human, with that dependency stated") Suggested: Promise in Lane that an issue whose change needs a lower-layer version still unreleased because its release waits on the human also waits on the human, with that dependency named, and let the lane learn which releases are held.

## Findings

- untested `cover:Followup/Collect`: no generated path sends severalCollected (a path made for it stops: NextRelease sends repositoryLeft, not allReleased): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/NextRelease`: no generated path sends repositoryLeft (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/MarkTicket`: no generated path sends wayfinderCommented (a path made for it stops: WaitingLeft sends listEmpty, not listOpen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Followup/MarkTicketStopped (no generated path sends markTicketStopped)
- untested `cover:Followup/LanesChildFailed`: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/ReleaseOneChildFailed`: no generated path sends releaseOneChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/RunGateChildFailed`: no generated path sends runGateChildFailed (a path made for it stops: Lanes: Lane never sends RunGateChildFailed:runGateChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Release/RunGateChildFailed (no generated path sends runGateChildFailed)
- untested `cover:Release/FindVersionPr`: no generated path sends dependencyHeld (a path made for it stops: ReleaseOne: Release never sends FindVersionPr:dependencyHeld): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `rule-no-case:Gate/Passes/ApplyFixes`: fixedAgain: no case makes its rule hold (when outputs.event == "fixedAgain" && has(outputs.head) && trim(outputs.head) != "" && has(outputs.fixCi) && trim(outputs.fix); it reads outputs.head, outputs.fixCi, outputs.fixFiled, vars.reviewedHead, params.firstHead together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/ApplyFixes: no output of its agent takes fixedAgain (schema-minimal, its stand-in rows, built from its rule))
- unchecked `needed:Followup`: parameter branch of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter home of Lane (Lanes → Lane/RunGate): no path checks it where it is used
- unchecked `needed:Followup`: parameter laneBrief of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter home of Release (ReleaseOne → Release/RunGate): no path checks it where it is used
- unchecked `needed:Gate`: var humanSteps (Judge, ApplyFixes, ReviewStopped, JudgeStopped, ApplyFixesStopped → RecordWaiting): no path checks it where it is used
- unchecked `needed:Gate`: var decision (Judge → AfterFix): no path checks it where it is used
- unchecked `needed:Gate`: var acceptedHead (ApplyFixes → ApplyFixesStopped): no path checks it where it is used
- unchecked `needed:Gate`: var fixFiled (ApplyFixes, ApplyFixesStopped → ApplyFixesStopped, RecordCleared, RecordWaiting): no path checks it where it is used
- unchecked `needed:Lane`: var usedBranches (OpenLane, AskBranch → AskBranch): no path checks it where it is used
- unchecked `needed:Lane`: var acceptedPr (FixIssue → FixIssueStopped): no path checks it where it is used
- unchecked `needed:Lane`: var headSha (FixIssue → RunGate): no path checks it where it is used
- unchecked `needed:Lane`: parameter subject of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used
- unchecked `needed:Lane`: parameter pr of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used
- unchecked `needed:Release`: var versionHead (FindVersionPr → RunGate): no path checks it where it is used
- unchecked `needed:Release`: parameter subject of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used
- unchecked `needed:Release`: parameter pr of Gate (RunGate → Gate/RecordCleared, Gate/RecordWaiting): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `commit-note-note-refused` | `waitingOnHuman` | `CommitNote` sends `noteRefused` back to `WaitingLeft` once |
| `link-note-note-linked` | `resolved` | `LinkNote` sends `noteLinked` back to `WaitingLeft` once |
| `checkpoint-stopped` | `waitingOnHuman` | `CheckpointStopped` sends `checkpointStopped` back to `TellHuman` once |
| `judge-note-stopped` | `waitingOnHuman` | `JudgeNoteStopped` sends `judgeNoteStopped` back to `TellHuman` once |
| `commit-note-stopped` | `waitingOnHuman` | `CommitNoteStopped` sends `commitNoteStopped` back to `TellHuman` once |
| `link-note-stopped` | `waitingOnHuman` | `LinkNoteStopped` sends `linkNoteStopped` back to `TellHuman` once |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint`, `JudgeNote` |
| `commit-note-revised` | `resolved` | the check sends a malformed answer back once: `CommitNote`, `LinkNote` |
| `collect-none-found` | `nothingToDo` | `Collect` sends `noneFound` |
| `collect-failed` | `stopped` | `Collect` sends `failed` |
| `write-lane-brief-check-failed` | `stopped` | `WriteLaneBrief` sends `checkFailed` |
| `write-lane-brief-failed` | `stopped` | `WriteLaneBrief` sends `failed` |
| `lanes-lane-waiting` | `waitingOnHuman` | `Lanes` sends `laneWaiting` |
| `release-one-release-waiting` | `waitingOnHuman` | `ReleaseOne` sends `releaseWaiting` |
| `draft-handoff-check-failed` | `waitingOnHuman` | `DraftHandoff` sends `checkFailed` |
| `draft-handoff-failed` | `waitingOnHuman` | `DraftHandoff` sends `failed` |
| `checkpoint-failed` | `waitingOnHuman` | `Checkpoint` sends `failed` |
| `judge-note-failed` | `waitingOnHuman` | `JudgeNote` sends `failed` |
| `commit-note-failed` | `waitingOnHuman` | `CommitNote` sends `failed` |
| `link-note-failed` | `waitingOnHuman` | `LinkNote` sends `failed` |
| `lane-merge-issue-merged-twice` | `resolved` | one Lane: `MergeIssue` sends `merged` back to `NextIssue` twice, on the route of `resolved` |
| `lane-merge-issue-merge-held-twice-elsewhere` | `waitingOnHuman` | one Lane: `MergeIssue` sends `mergeHeld` back to `PostWaiting` twice, on the route of `lanes-lane-waiting` |
| `lane-branch-blocked-branch-free-twice-elsewhere` | `waitingOnHuman` | one Lane: `BranchBlocked` sends `branchFree` back to `NextIssue` twice, on the route of `lanes-lane-waiting` |
| `lane-fix-issue-stopped-fix-issue-stopped-twice-elsewhere` | `waitingOnHuman` | one Lane: `FixIssueStopped` sends `fixIssueStopped` back to `PostWaiting` twice, on the route of `lanes-lane-waiting` |
| `lane-merge-issue-stopped-merge-issue-stopped-twice-elsewhere` | `waitingOnHuman` | one Lane: `MergeIssueStopped` sends `mergeIssueStopped` back to `PostWaiting` twice, on the route of `lanes-lane-waiting` |
| `lane-post-waiting-stopped-post-waiting-stopped-twice-elsewhere` | `waitingOnHuman` | one Lane: `PostWaitingStopped` sends `postWaitingStopped` back to `BranchBlocked` twice, on the route of `lanes-lane-waiting` |
| `lane-ask-branch-branch-declined-elsewhere` | `waitingOnHuman` | one Lane: `AskBranch` sends `branchDeclined`, on the route of `lanes-lane-waiting` |
| `lane-prepare-stopped-prepare-stopped-elsewhere` | `waitingOnHuman` | one Lane: `PrepareStopped` sends `prepareStopped`, on the route of `lanes-lane-waiting` |
| `lane-claim-stopped-claim-stopped-elsewhere` | `waitingOnHuman` | one Lane: `ClaimStopped` sends `claimStopped`, on the route of `lanes-lane-waiting` |
| `lane-comment-rest-stopped-comment-rest-stopped-elsewhere` | `waitingOnHuman` | one Lane: `CommentRestStopped` sends `commentRestStopped`, on the route of `lanes-lane-waiting` |
| `lane-prepare-revise` | `resolved` | one Lane: the check sends `Prepare`'s malformed answer back once, on the route of `resolved` |
| `lane-claim-revise` | `resolved` | one Lane: the check sends `Claim`'s malformed answer back once, on the route of `resolved` |
| `lane-fix-issue-revise` | `resolved` | one Lane: the check sends `FixIssue`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-issue-revise` | `resolved` | one Lane: the check sends `MergeIssue`'s malformed answer back once, on the route of `resolved` |
| `lane-post-waiting-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `PostWaiting`'s malformed answer back once, on the route of `lanes-lane-waiting` |
| `lane-comment-rest-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `CommentRest`'s malformed answer back once, on the route of `lanes-lane-waiting` |
| `gate-judge-passes-spent-elsewhere` | `waitingOnHuman` | one Gate: loop `passes` spent, `Judge` sends `passesSpent`, on the route of `lanes-lane-waiting` |
| `gate-judge-critical-fix-asked-twice-elsewhere` | `waitingOnHuman` | one Gate: loop `passes` taken twice, on the route of `lanes-lane-waiting` |
| `gate-judge-fix-asked-elsewhere` | `waitingOnHuman` | one Gate: `Judge` sends `fixAsked`, on the route of `lanes-lane-waiting` |
| `gate-after-fix-fix-suffices-elsewhere` | `waitingOnHuman` | one Gate: `AfterFix` sends `fixSuffices`, on the route of `lanes-lane-waiting` |
| `gate-review-stopped-review-stopped-elsewhere` | `waitingOnHuman` | one Gate: `ReviewStopped` sends `reviewStopped`, on the route of `lanes-lane-waiting` |
| `gate-judge-stopped-judge-stopped-elsewhere` | `waitingOnHuman` | one Gate: `JudgeStopped` sends `judgeStopped`, on the route of `lanes-lane-waiting` |
| `gate-apply-fixes-stopped-apply-fixes-stopped-elsewhere` | `waitingOnHuman` | one Gate: `ApplyFixesStopped` sends `applyFixesStopped`, on the route of `lanes-lane-waiting` |
| `gate-review-revise` | `resolved` | one Gate: the check sends `Review`'s malformed answer back once, on the route of `resolved` |
| `gate-judge-revise` | `resolved` | one Gate: the check sends `Judge`'s malformed answer back once, on the route of `resolved` |
| `gate-apply-fixes-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `ApplyFixes`'s malformed answer back once, on the route of `lanes-lane-waiting` |
| `release-first-publish-brand-new-elsewhere` | `waitingOnHuman` | one Release: `FirstPublish` sends `brandNew`, on the route of `release-one-release-waiting` |
| `release-first-publish-all-known` | `resolved` | one Release: `FirstPublish` sends `allKnown`, on the route of `resolved` |
| `release-merge-version-version-held-elsewhere` | `waitingOnHuman` | one Release: `MergeVersion` sends `versionHeld`, on the route of `release-one-release-waiting` |
| `release-await-publish-trust-missing-elsewhere` | `waitingOnHuman` | one Release: `AwaitPublish` sends `trustMissing`, on the route of `release-one-release-waiting` |
| `release-await-publish-job-failed-elsewhere` | `waitingOnHuman` | one Release: `AwaitPublish` sends `jobFailed`, on the route of `release-one-release-waiting` |
| `release-confirm-versions-not-served-elsewhere` | `waitingOnHuman` | one Release: `ConfirmVersions` sends `notServed`, on the route of `release-one-release-waiting` |
| `release-find-version-pr-stopped-find-version-pr-stopped-elsewhere` | `waitingOnHuman` | one Release: `FindVersionPrStopped` sends `findVersionPrStopped`, on the route of `release-one-release-waiting` |
| `release-comment-first-publish-stopped-comment-first-publish-stopped-elsewhere` | `waitingOnHuman` | one Release: `CommentFirstPublishStopped` sends `commentFirstPublishStopped`, on the route of `release-one-release-waiting` |
| `release-merge-version-stopped-merge-version-stopped-elsewhere` | `waitingOnHuman` | one Release: `MergeVersionStopped` sends `mergeVersionStopped`, on the route of `release-one-release-waiting` |
| `release-await-publish-stopped-await-publish-stopped-elsewhere` | `waitingOnHuman` | one Release: `AwaitPublishStopped` sends `awaitPublishStopped`, on the route of `release-one-release-waiting` |
| `release-confirm-versions-stopped-confirm-versions-stopped-elsewhere` | `waitingOnHuman` | one Release: `ConfirmVersionsStopped` sends `confirmVersionsStopped`, on the route of `release-one-release-waiting` |
| `release-comment-trust-stopped-comment-trust-stopped-elsewhere` | `waitingOnHuman` | one Release: `CommentTrustStopped` sends `commentTrustStopped`, on the route of `release-one-release-waiting` |
| `release-comment-waiting-stopped-comment-waiting-stopped-elsewhere` | `waitingOnHuman` | one Release: `CommentWaitingStopped` sends `commentWaitingStopped`, on the route of `release-one-release-waiting` |
| `release-find-version-pr-revise` | `resolved` | one Release: the check sends `FindVersionPr`'s malformed answer back once, on the route of `resolved` |
| `release-comment-first-publish-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `CommentFirstPublish`'s malformed answer back once, on the route of `release-one-release-waiting` |
| `release-merge-version-revise` | `resolved` | one Release: the check sends `MergeVersion`'s malformed answer back once, on the route of `resolved` |
| `release-await-publish-revise` | `resolved` | one Release: the check sends `AwaitPublish`'s malformed answer back once, on the route of `resolved` |
| `release-confirm-versions-revise` | `resolved` | one Release: the check sends `ConfirmVersions`'s malformed answer back once, on the route of `resolved` |
| `release-comment-trust-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `CommentTrust`'s malformed answer back once, on the route of `release-one-release-waiting` |
| `release-comment-waiting-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `CommentWaiting`'s malformed answer back once, on the route of `release-one-release-waiting` |
| `collect-revised-merge-issue-resolved` | `resolved` | the check sends a malformed answer back once: `Collect`, `WriteLaneBrief`, `DraftHandoff`; a child sends `mergeHeld` at `MergeIssue`; there `HowItEnds` sends `resolved` |

Notes:
- no writer of toRelease before it is read
- no writer of waitingOpen before it is read
- path waiting-on-human dropped: not realizable by the generated data (HowItEnds sends resolved, not waitingOnHuman)
- path mark-ticket-wayfinder-commented dropped: not realizable by the generated data (WaitingLeft sends listEmpty, not listOpen)
- path mark-ticket-stopped dropped: not realizable by the generated data (WaitingLeft sends listEmpty, not listOpen)
- path collect-revised dropped: not realizable by the generated data (HowItEnds sends resolved, not waitingOnHuman)
- path mark-ticket-revised dropped: not realizable by the generated data (WaitingLeft sends listEmpty, not listOpen)
- path collect-several-collected dropped: not realizable by the generated data (NextRelease sends repositoryLeft, not allReleased)
- path mark-ticket-failed dropped: not realizable by the generated data (WaitingLeft sends listEmpty, not listOpen)
- path lane-ask-branch-branch-named-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchNamed)
- path lane-ask-branch-branch-named-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchNamed)
- path lane-run-gate-child-failed-run-gate-child-failed-twice dropped: not realizable by the generated data (Lanes: Lane never sends RunGateChildFailed:runGateChildFailed)
- path lane-run-gate-child-failed-run-gate-child-failed-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends RunGateChildFailed:runGateChildFailed)
- path lane-run-gate-child-failed-run-gate-child-failed dropped: not realizable by the generated data (Lanes: Lane never sends RunGateChildFailed:runGateChildFailed)
- path lane-run-gate-child-failed-run-gate-child-failed-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends RunGateChildFailed:runGateChildFailed)
- path release-find-version-pr-dependency-held dropped: not realizable by the generated data (ReleaseOne: Release never sends FindVersionPr:dependencyHeld)
- path release-find-version-pr-dependency-held-elsewhere dropped: not realizable by the generated data (ReleaseOne: Release never sends FindVersionPr:dependencyHeld: FindVersionPr's example for dependencyHeld is refused there by its own check: Name in trouble the repository of heldBelow this release needs, as owner/name; if it needs none, hand the pull request back. (this child has repo 'acme/core', home '/fixtures/home': an example can hold {{inputs.<parameter>}} to fit every child))
- path release-run-gate-child-failed-run-gate-child-failed dropped: not realizable by the generated data (ReleaseOne: Release never sends RunGateChildFailed:runGateChildFailed)
- path release-run-gate-child-failed-run-gate-child-failed-elsewhere dropped: not realizable by the generated data (ReleaseOne: Release never sends RunGateChildFailed:runGateChildFailed: FindVersionPr's example for dependencyHeld is refused there by its own check: Name in trouble the repository of heldBelow this release needs, as owner/name; if it needs none, hand the pull request back. (this child has repo 'acme/core', home '/fixtures/home': an example can hold {{inputs.<parameter>}} to fit every child))
- path collect-several-collected-merge-issue dropped: not realizable by the generated data (NextRelease sends repositoryLeft, not allReleased)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `noRootTicket` | When the human names a list of issues and no root ticket, where does the hand-off go? | Only to the human, in the report. Do not open a root ticket. Each issue left waiting still carries its own 'Waiting on human' comment with the exact steps. 'Checkpoint the root ticket first' presumes a root ticket exists, but step 1 also allows a bare list of issues ('or a list of `owner/repo#n` references'), and the issues themselves can hold what is left. | assume | Followup/RootKnown sends noTicket to TellHuman; Lane/PostWaiting and Lane/CommentRest comment on every issue left waiting. |
| `lowerLayerHeld` | When a lower layer's release waits on the human, do the higher layers still release? | Yes, each goes through its own gate, because the purpose is to get as many issues as possible merged and released, and an unrelated hold should not stop a higher layer. The exception is practice, consistent with 'The job holds back that package's dependents too': a higher-layer change or release that needs the unreleased lower-layer version also waits on the human, with that dependency stated. | assume | Followup/NextRelease goes on past a held release; heldRepos goes to Release as heldBelow, and Release/FindVersionPr sends dependencyHeld to CommentWaiting; Lane/FixIssue leaves a change that needs an unreleased version to the human. |
| `noBranchName` | When the human gives no other branch name, what becomes of the rest of the lane? | Report the rest of the lane as waiting on the human, and still release what was merged. Each issue should end merged and closed or waiting on the human, and an open pull request blocks only further work on that branch, not the release of what has already merged. | assume | Lane/AskBranch.branchDeclined goes to CommentRest and HandBack; Followup then runs the repository's Release. |
| `publishFails` | What happens when the publish job fails for another reason than a 404, or npm does not serve a version after a green job? | This is practice, not text, apart from the flake rule. If the failure is a flake, re-run only the failed jobs and file the flake ('Along the way'). After a green job, allow a few minutes for npm to propagate and check `npm view` again. If it still fails or the version is still not served, it waits on the human with what was found (job log, error, versions expected and served). Do not improvise a fix to the release path in the session. A real code defect found this way is filed as a new issue in the project's tracker. | fact | Release/AwaitPublish (flake re-run and filed, jobFailed) and Release/ConfirmVersions (look again, notServed) go to CommentWaiting; releaseFiled holds the issues filed. |

## Outside systems and their fakes

- tracker: GitHub: the issues, pull requests, check runs and publish jobs of every repository, through gh. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- npm registry: npm, which serves the published versions. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).
- repositories: The git repositories: the root one with the process documents and the briefs, and each project's. Fake: a git repository in `fixtures/home`, `fixtures/core`, `fixtures/web`, made by `fixtures/setup.sh`; agents reach it through the start parameter `home`.

## Departures (what the model cannot express)

- A lane is one agent call for each issue, not one agent for up to about seven: Each issue starts with a fresh context, which is what the batches are for; the Release process does the last batch's part. (source: "Split a lane of more than about seven issues into sequential batches")
- Issue pull requests of higher layers may merge before those of lower layers; only the releases are ordered by layer: The source starts all lanes at once, so only the release step can wait for the lower layers. Releases run one repository at a time, after every lane has handed back. (source: "so lower layers merge and release first")
- Repositories are prepared inside their lanes, after the lane brief is written: Preparation is work for each repository; it still comes before the lane's first issue. (source: "For each repository:")
- The rules on ports, processes, scratch clones and background waiting stand in the briefs and are not checked: No result of a step shows whether an agent kept them. (source: "Lanes and reviewers run side by side")

## Assumptions and ambiguities

- An issue closed or claimed by another between collecting and its turn is set aside with the reason: The source sets such issues aside when collecting; the same holds later. (source: "it has no live claim")
- Release comments go on the version pull request: The source does not say where; that is the thing that waits. (source: "Comment `Waiting on human: first publish of <package>`")
- A repository without a version pull request has nothing to release: Where nothing was merged no version pull request exists. (source: "A lane's last step hands back its repository's version pull request")
- A plain list without a root ticket gets no handoff note, only the report: The note is linked from the root ticket; the report holds the same text. (source: "comment one line on the root ticket linking the note")

## Out of scope

- That lanes have no Agent tool to launch a reviewer: It is the reason the session runs the gate; the process starts the reviewer itself. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `oneCollected`, `severalCollected`, `nothingLeft`, `noneFound` |
| `Followup/WriteLaneBrief` | session | normal | medium | `briefed` |
| `Followup/DraftHandoff` | session | normal | medium | `drafted` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/JudgeNote` | session | normal | medium | `issuesHoldIt`, `noteNeeded` |
| `Followup/CommitNote` | session | normal | medium | `noteCommitted`, `noteRefused` |
| `Followup/LinkNote` | session | small | low | `noteLinked` |
| `Followup/MarkTicket` | session | small | low | `labelled`, `wayfinderCommented` |
| `Lane/Prepare` | session | normal | medium | `prepared`, `notAttached` |
| `Lane/Claim` | session | small | low | `claimed`, `notClaimable` |
| `Lane/FixIssue` | lane | big | high | `prHandedBack`, `humanMustAct` |
| `Lane/MergeIssue` | lane | normal | medium | `merged`, `mergeHeld` |
| `Lane/PostWaiting` | lane | small | low | `waitingPosted` |
| `Lane/CommentRest` | session | small | low | `restCommented` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `nothingToFix`, `fixAsked`, `criticalFixAsked`, `humanAsked` |
| `Gate/ApplyFixes` | lane | big | high | `fixed`, `fixedAgain`, `notFixable` |
| `Release/FindVersionPr` | lane | normal | medium | `versionHandedBack`, `noVersionPr`, `dependencyHeld` |
| `Release/CommentFirstPublish` | session | small | low | `firstPublishAsked` |
| `Release/MergeVersion` | session | normal | medium | `versionMerged`, `versionHeld` |
| `Release/AwaitPublish` | session | small | low | `jobGreen`, `trustMissing`, `jobFailed` |
| `Release/ConfirmVersions` | session | small | low | `served`, `notServed` |
| `Release/CommentTrust` | session | small | low | `trustAsked` |
| `Release/CommentWaiting` | session | small | low | `waitingAsked` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 6036 lines of JSON; 4 process(es), 82 leaves (24 agent), 92 states with composites;
- library: 144 generated files, 44310 lines; 70 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Shared as Run's shared data
  actor role_human as human
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect (home, request)
  Followup_agent-->>Followup: Collect_rounds, candidates, heldRepos, lanes, nextRepo, noneReason, rootTicket, setAside, toRelease
  Followup->>Followup_agent: WriteLaneBrief (lane-brief.md, home, lanes)
  Followup_agent-->>Followup: lane-brief.md, WriteLaneBrief_rounds
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (repo, issues, branch, home, laneBrief)
      Lane->>Lane_agent: Prepare (repo-notes.md, home, repo, waiting)
      Lane_agent-->>Lane: repo-notes.md, Prepare_rounds, trouble, waiting
      Lane->>Lane_agent: CommentRest (issues, repo, results, waiting)
      Lane_agent-->>Lane: CommentRest_rounds, commented
      Note over Lane: WorkIssue
      Lane->>Lane_agent: Claim (branchName, home, issueRef, position, results)
      Lane_agent-->>Lane: Claim_rounds, claim, claimState, filed, position, prOpen, results
      Lane->>Lane_agent: FixIssue (lane-task.md, repo-notes.md, acceptedPr, branchName, home, issueNote, issueRef)
      Lane_agent-->>Lane: FixIssue_rounds, acceptedPr, ci, filed, headSha, pr, prOpen, trouble
      loop each item of [vars.issueRef]
        Lane->>+Gate: RunGate spawns Gate (subject, repo, pr, firstHead, risk, repoNotes, home)
          Note over Gate: Passes
          Gate->>Gate_agent: Review (findings.md, verdict.md, firstHead, head, home, pr, repo, repoNotes, reviewedHead, risk)
          Gate_agent-->>Gate: findings.md, Review_rounds, reviewedHead
          Gate->>Gate_agent: Judge (findings.md, verdict.md, home, passes, pr, repo, risk, subject)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, decision, humanSteps, passes, stepsAsked
          Gate->>Gate_agent: ApplyFixes (verdict.md, firstHead, fixFiled, home, pr, repo, repoNotes, reviewedHead)
          Gate_agent-->>Gate: ApplyFixes_rounds, acceptedHead, fixCi, fixFiled, head, humanSteps
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —criticalFixAsked→ ApplyFixes
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: ApplyFixes —fixedAgain→ AfterFix
          Note over Gate: again: ApplyFixes —failed→ ApplyFixesStopped
          Note over Gate: again: AfterFix —reverify→ Review
          Gate->>Shared: RecordCleared writes gates/*.md
          Gate->>Shared: RecordWaiting writes gates/*.md
          Note over Gate: again: Passes —humanAsked→ RecordWaiting
          Note over Gate: again: Passes —notFixable→ RecordWaiting
          Note over Gate: again: Passes —fixSuffices→ RecordCleared
          Note over Gate: again: Passes —reviewStopped→ RecordWaiting
          Note over Gate: again: Passes —judgeStopped→ RecordWaiting
          Note over Gate: again: Passes —applyFixesStopped→ RecordWaiting
        Gate-->>-Lane: cleared | waitingOnHuman (RunGate joins)
      end
      Lane->>Lane_agent: PostWaiting (gate-record.md, filed, issueRef, position, pr, prOpen, results, trouble, waiting)
      Lane_agent-->>Lane: PostWaiting_rounds, position, results, waiting, waitingComment
      Shared-->>Lane: TakeCleared reads gates/*.md
      Shared-->>Lane: TakeWaiting reads gates/*.md
      Lane->>Lane_agent: MergeIssue (gate-record.md, filed, issueRef, position, pr, repo, results)
      Lane_agent-->>Lane: MergeIssue_rounds, issueState, mergedHead, position, prOpen, recordUrl, results, trouble
      Note over Lane: again: Claim —failed→ ClaimStopped
      Note over Lane: again: FixIssue —failed→ FixIssueStopped
      Note over Lane: again: ClaimStopped —claimStopped→ PostWaiting
      Note over Lane: again: PostWaiting —failed→ PostWaitingStopped
      Note over Lane: again: FixIssueStopped —fixIssueStopped→ PostWaiting
      Note over Lane: again: TakeWaiting —heldTaken→ PostWaiting
      Note over Lane: again: RunGateChildFailed —runGateChildFailed→ PostWaiting
      Note over Lane: again: MergeIssue —mergeHeld→ PostWaiting
      Note over Lane: again: MergeIssue —failed→ MergeIssueStopped
      Note over Lane: again: MergeIssueStopped —mergeIssueStopped→ PostWaiting
      Shared-->>Lane: HandBack reads gates/*.md
      Lane->>Shared: HandBack writes lanes/*.md
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Note over Lane: again: Prepare —failed→ PrepareStopped
      Note over Lane: again: CommentRest —restCommented→ HandBack
      Note over Lane: again: CommentRest —failed→ CommentRestStopped
      Note over Lane: again: PrepareStopped —prepareStopped→ CommentRest
      Note over Lane: again: WorkIssue —notClaimable→ NextIssue
      Note over Lane: again: WorkIssue —merged→ NextIssue
      Note over Lane: again: WorkIssue —postWaitingStopped→ BranchBlocked
      Note over Lane: again: CommentRestStopped —commentRestStopped→ HandBack
      Note over Lane: again: BranchBlocked —branchFree→ NextIssue
      Note over Lane: again: AskBranch —branchNamed→ NextIssue
      Note over Lane: again: AskBranch —branchDeclined→ CommentRest
    Lane-->>-Followup: handedBack | waitingOnHuman (Lanes joins)
  end
  Note over Followup: Releases
  loop each item of [vars.nextRepo]
    Followup->>+Release: ReleaseOne spawns Release (repo, home, heldBelow)
      Shared-->>Release: TakeLane reads lanes/*.md
      Note over Release: VersionGate
      Release->>Release_agent: FindVersionPr (lane.md, heldBelow, repo)
      Release_agent-->>Release: FindVersionPr_rounds, newPackages, noRelease, trouble, versionCi, versionHead, versionPr, versions
      loop each item of [params.repo + " version"]
        Release->>+Gate: RunGate spawns Gate (subject, repo, pr, firstHead, risk, repoNotes, home)
          Note over Gate: Passes
          Gate->>Gate_agent: Review (findings.md, verdict.md, firstHead, head, home, pr, repo, repoNotes, reviewedHead, risk)
          Gate_agent-->>Gate: findings.md, Review_rounds, reviewedHead
          Gate->>Gate_agent: Judge (findings.md, verdict.md, home, passes, pr, repo, risk, subject)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, decision, humanSteps, passes, stepsAsked
          Gate->>Gate_agent: ApplyFixes (verdict.md, firstHead, fixFiled, home, pr, repo, repoNotes, reviewedHead)
          Gate_agent-->>Gate: ApplyFixes_rounds, acceptedHead, fixCi, fixFiled, head, humanSteps
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —criticalFixAsked→ ApplyFixes
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: ApplyFixes —fixedAgain→ AfterFix
          Note over Gate: again: ApplyFixes —failed→ ApplyFixesStopped
          Note over Gate: again: AfterFix —reverify→ Review
          Gate->>Shared: RecordCleared writes gates/*.md
          Gate->>Shared: RecordWaiting writes gates/*.md
          Note over Gate: again: Passes —humanAsked→ RecordWaiting
          Note over Gate: again: Passes —notFixable→ RecordWaiting
          Note over Gate: again: Passes —fixSuffices→ RecordCleared
          Note over Gate: again: Passes —reviewStopped→ RecordWaiting
          Note over Gate: again: Passes —judgeStopped→ RecordWaiting
          Note over Gate: again: Passes —applyFixesStopped→ RecordWaiting
        Gate-->>-Release: cleared | waitingOnHuman (RunGate joins)
      end
      Shared-->>Release: TakeCleared reads gates/*.md
      Shared-->>Release: TakeWaiting reads gates/*.md
      Note over Release: again: FindVersionPr —failed→ FindVersionPrStopped
      Release->>Shared: RecordNothing writes releases/*.md
      Release->>Release_agent: CommentWaiting (gate-record.md, repo, trouble, versionPr)
      Release_agent-->>Release: CommentWaiting_rounds, releaseComment, releaseState
      Release->>Shared: RecordWaiting writes releases/*.md
      Release->>Release_agent: CommentFirstPublish (lane.md, newPackages, repo, versionPr)
      Release_agent-->>Release: CommentFirstPublish_rounds, releaseComment, releaseState
      Note over Release: Publish
      Release->>Release_agent: MergeVersion (gate-record.md, repo, versionPr)
      Release_agent-->>Release: MergeVersion_rounds, mergeCommit, mergedHead, trouble
      Release->>Release_agent: AwaitPublish (mergeCommit, repo)
      Release_agent-->>Release: AwaitPublish_rounds, blockedPackage, publishResult, releaseFiled, trouble
      Release->>Release_agent: ConfirmVersions (repo, versions)
      Release_agent-->>Release: ConfirmVersions_rounds, confirmFiled, releaseState, served, trouble
      Note over Release: again: MergeVersion —failed→ MergeVersionStopped
      Note over Release: again: AwaitPublish —failed→ AwaitPublishStopped
      Note over Release: again: ConfirmVersions —failed→ ConfirmVersionsStopped
      Release->>Release_agent: CommentTrust (lane.md, blockedPackage, repo, versionPr, versions)
      Release_agent-->>Release: CommentTrust_rounds, releaseComment, releaseState
      Release->>Shared: RecordRelease writes releases/*.md
      Note over Release: again: VersionGate —heldTaken→ CommentWaiting
      Note over Release: again: VersionGate —findVersionPrStopped→ CommentWaiting
      Note over Release: again: VersionGate —runGateChildFailed→ CommentWaiting
      Note over Release: again: CommentWaiting —failed→ CommentWaitingStopped
      Note over Release: again: CommentWaitingStopped —commentWaitingStopped→ RecordWaiting
      Note over Release: again: CommentFirstPublish —firstPublishAsked→ RecordWaiting
      Note over Release: again: CommentFirstPublish —failed→ CommentFirstPublishStopped
      Note over Release: again: Publish —versionHeld→ CommentWaiting
      Note over Release: again: Publish —jobFailed→ CommentWaiting
      Note over Release: again: Publish —notServed→ CommentWaiting
      Note over Release: again: Publish —mergeVersionStopped→ CommentWaiting
      Note over Release: again: Publish —awaitPublishStopped→ CommentWaiting
      Note over Release: again: Publish —confirmVersionsStopped→ CommentWaiting
      Note over Release: again: CommentFirstPublishStopped —commentFirstPublishStopped→ RecordWaiting
      Note over Release: again: CommentTrust —trustAsked→ RecordWaiting
      Note over Release: again: CommentTrust —failed→ CommentTrustStopped
      Note over Release: again: CommentTrustStopped —commentTrustStopped→ RecordWaiting
    Release-->>-Followup: released | waitingOnHuman | nothingToRelease (ReleaseOne joins)
  end
  Note over Followup: again: ReleaseOne —releaseWaiting→ NextRelease
  Note over Followup: again: NextRelease —repositoryLeft→ ReleaseOne
  Note over Followup: again: ReleaseOneChildFailed —releaseOneChildFailed→ NextRelease
  Shared-->>Followup: Gather reads lanes/*.md
  Shared-->>Followup: Gather reads releases/*.md
  Note over Followup: HandOff
  Followup->>Followup_agent: DraftHandoff (checkpoint.md, handoff.md, records.md, home, lanes, setAside, waitingOpen)
  Followup_agent-->>Followup: checkpoint.md, handoff.md, DraftHandoff_rounds, draftAccepted
  Followup->>Followup_agent: Checkpoint (checkpoint.md, rootTicket)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: JudgeNote (handoff.md, home)
  Followup_agent-->>Followup: JudgeNote_rounds, noteReason
  Followup->>Followup_agent: CommitNote (handoff.md, home, noteReason, sessionBranch)
  Followup_agent-->>Followup: CommitNote_rounds, noteUrl, trouble, waitingOpen
  Followup->>Followup_agent: MarkTicket (handoff.md, rootTicket)
  Followup_agent-->>Followup: MarkTicket_rounds, ticketMark
  Followup->>Followup_agent: LinkNote (noteUrl, rootTicket)
  Followup_agent-->>Followup: LinkNote_rounds, linkUrl
  Note over Followup: again: DraftHandoff —failed→ DraftHandoffStopped
  Note over Followup: again: Checkpoint —failed→ CheckpointStopped
  Note over Followup: again: JudgeNote —failed→ JudgeNoteStopped
  Note over Followup: again: CommitNote —noteRefused→ WaitingLeft
  Note over Followup: again: CommitNote —failed→ CommitNoteStopped
  Note over Followup: again: MarkTicket —failed→ MarkTicketStopped
  Note over Followup: again: LinkNote —noteLinked→ WaitingLeft
  Note over Followup: again: LinkNote —failed→ LinkNoteStopped
  Note over Followup: again: Collect —severalCollected→ WriteLaneBrief
  Note over Followup: again: Collect —noneFound→ ReportNothing
  Note over Followup: again: Collect —failed→ CollectStopped
  Note over Followup: again: WriteLaneBrief —failed→ WriteLaneBriefStopped
  Note over Followup: again: Lanes —laneWaiting→ Releases
  Note over Followup: again: WriteLaneBriefStopped —writeLaneBriefStopped→ ReportStopped
  Note over Followup: again: LanesChildFailed —lanesChildFailed→ Releases
  Note over Followup: again: HandOff —listEmpty→ TellHuman
  Note over Followup: again: HandOff —labelled→ TellHuman
  Note over Followup: again: HandOff —wayfinderCommented→ TellHuman
  Note over Followup: again: HandOff —draftHandoffStopped→ TellHuman
  Note over Followup: again: HandOff —checkpointStopped→ TellHuman
  Note over Followup: again: HandOff —judgeNoteStopped→ TellHuman
  Note over Followup: again: HandOff —commitNoteStopped→ TellHuman
  Note over Followup: again: HandOff —linkNoteStopped→ TellHuman
  Note over Followup: again: HandOff —markTicketStopped→ TellHuman
```

