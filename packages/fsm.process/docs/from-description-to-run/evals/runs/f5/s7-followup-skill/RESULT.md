# RESULT

Verified with stand-ins, no real agent tried: 2 process(es) compiled by the Formalize3 compiler from `model.json` (4071 lines) into 122 files (27179 lines). 59 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Followup 47 pairs, 20 covering routes; Lane 94 pairs, 39 covering routes; 59 ms)
cases: ok (42 table leaves, 31073 cases, 30 from cases.json; 2 events produced only with route data; 4197 ms)
  warning   NO CASE Lane/ReleaseGate/ReviewRelease: releaseReviewed: no case makes its rule hold (when outputs.event == "releaseReviewed" && "release-review.md" in files && files["release-review.md"] != "" && hasHeading(fil); it reads files["release-review.md"], outputs.releaseReviewedSha, vars.sentReviewRelease together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Lane/TakeIssue: the simulated data takes issueTaken, not releaseDue (the route's earlier inputs decide it))
  unreached Lane/ReleaseGate/ReviewRelease: rule 1 (releaseReviewed) never holds in 108 cases
  paths-needed: 50 crossings, 23 covered, 27 no path checks; keep 2 of 60 paths: lane-merge-issue-merge-refused-twice-elsewhere, real-as-given
  NEEDED      Followup: parameter checkout of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Followup: parameter notes of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Followup: parameter brief of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Followup: parameter branch of Lane (RunLanes → Lane/WritePrompt): no path checks it where it is used
  NEEDED      Lane: var releaseBlock (WritePrompt, JudgeRelease, FixRelease, RouteRelease, MergeRelease, ConfirmPublish → CommentRelease, KeepRelease): no path checks it where it is used
  NEEDED      Lane: var issue (WritePrompt, TakeIssue → FixIssue, MergeIssue, MarkWaiting, KeepWaiting): no path checks it where it is used
  NEEDED      Lane: var gateNote (WritePrompt, TakeIssue, Judge → MarkWaiting, KeepWaiting): no path checks it where it is used
  NEEDED      Lane: var blockNote (WritePrompt, TakeIssue, FixIssue, Judge, ApplyFixes, MergeIssue, FindVersionPr, JudgeRelease, FixRelease, MergeRelease → MarkWaiting, CommentRelease): no path checks it where it is used
  NEEDED      Lane: var reviewedSha (TakeIssue, Review → Review): no path checks it where it is used
  NEEDED      Lane: var passes (TakeIssue, Judge → Judge): no path checks it where it is used
  NEEDED      Lane: var headSha (FixIssue, ApplyFixes → Review, Judge, ApplyFixes, MergeIssue): no path checks it where it is used
  NEEDED      Lane: var decision (Judge → AfterFix): no path checks it where it is used
  NEEDED      Lane: var mergeSha (MergeIssue, MergeRelease → ConfirmPublish): no path checks it where it is used
  NEEDED      Lane: var unstarted (AskBranch → MarkRest): no path checks it where it is used
  NEEDED      Lane: var releaseReviewedSha (FindVersionPr, ReviewRelease → ReviewRelease): no path checks it where it is used
  NEEDED      Lane: var releasePasses (FindVersionPr, JudgeRelease → JudgeRelease): no path checks it where it is used
  NEEDED      Lane: var versionPr (FindVersionPr → ReviewRelease, JudgeRelease, FixRelease, MergeRelease, ConfirmPublish, CommentRelease): no path checks it where it is used
  NEEDED      Lane: var versionSha (FindVersionPr, FixRelease → ReviewRelease, JudgeRelease, FixRelease, MergeRelease): no path checks it where it is used
  NEEDED      Lane: var newPackages (FindVersionPr → RouteRelease, CommentRelease): no path checks it where it is used
  NEEDED      Lane: var releaseDecision (JudgeRelease → AfterReleaseFix): no path checks it where it is used
  NEEDED      Lane: var publishNote (ConfirmPublish → CommentRelease): no path checks it where it is used
  NEEDED      Lane: file lane-prompt.md (WritePrompt → FixIssue, ApplyFixes, FindVersionPr, FixRelease): no path checks it where it is used
  NEEDED      Lane: file review.md (Review → Judge): no path checks it where it is used
  NEEDED      Lane: file verdict.md (Judge → Review, ApplyFixes, MergeIssue, MarkWaiting): no path checks it where it is used
  NEEDED      Lane: file release-review.md (ReviewRelease → JudgeRelease): no path checks it where it is used
  NEEDED      Lane: file release-verdict.md (JudgeRelease → ReviewRelease, FixRelease, MergeRelease, CommentRelease): no path checks it where it is used
  branches: 19 decision branches, 19 taken by a path
PASS       as-given (resolved)
PASS       brief-lanes-check-failed (waitingOnHuman)
PASS       brief-lanes-failed (waitingOnHuman)
PASS       checkpoint-check-failed (resolved)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-revised (resolved)
PASS       claim-check-failed (waitingOnHuman)
PASS       claim-failed (waitingOnHuman)
PASS       collect-failed (waitingOnHuman)
PASS       collect-revised (resolved)
PASS       draft-note-check-failed (resolved)
PASS       draft-note-failed (resolved)
PASS       flag-ticket-check-failed (waitingOnHuman)
PASS       flag-ticket-commented-instead (waitingOnHuman)
PASS       flag-ticket-failed (waitingOnHuman)
PASS       flag-ticket-labelled (waitingOnHuman)
PASS       flag-ticket-revised (waitingOnHuman)
PASS       lane-after-fix-fix-suffices-twice (resolved)
PASS       lane-apply-fixes-fix-stuck-elsewhere (waitingOnHuman)
PASS       lane-apply-fixes-revise (resolved)
PASS       lane-ask-branch-no-branch-given-elsewhere (waitingOnHuman)
PASS       lane-branch-blocked-lane-free-twice-elsewhere (waitingOnHuman)
PASS       lane-comment-release-revise-elsewhere (waitingOnHuman)
PASS       lane-confirm-publish-not-served-elsewhere (waitingOnHuman)
PASS       lane-confirm-publish-revise (resolved)
PASS       lane-confirm-publish-trust-missing-elsewhere (waitingOnHuman)
PASS       lane-find-version-pr-revise (resolved)
PASS       lane-fix-issue-revise (resolved)
PASS       lane-fix-release-release-fix-stuck-elsewhere (waitingOnHuman)
PASS       lane-fix-release-revise (resolved)
PASS       lane-judge-critical-still-open-elsewhere (waitingOnHuman)
PASS       lane-judge-human-needed-twice-elsewhere (waitingOnHuman)
PASS       lane-judge-release-release-critical-open-elsewhere (waitingOnHuman)
PASS       lane-judge-release-release-fixes-asked (resolved)
PASS       lane-judge-release-release-human-needed-elsewhere (waitingOnHuman)
PASS       lane-judge-release-release-reverify-asked-twice (resolved)
PASS       lane-judge-release-revise (resolved)
PASS       lane-judge-reverify-asked-twice (resolved)
PASS       lane-judge-revise (resolved)
PASS       lane-mark-rest-check-failed-mark-rest-check-failed-elsewhere (waitingOnHuman)
PASS       lane-mark-rest-failed-mark-rest-failed-elsewhere (waitingOnHuman)
PASS       lane-mark-rest-revise-elsewhere (waitingOnHuman)
PASS       lane-mark-waiting-revise-elsewhere (waitingOnHuman)
PASS       lane-merge-issue-merge-refused-twice-elsewhere (waitingOnHuman)
PASS       lane-merge-issue-revise (resolved)
PASS       lane-merge-release-revise (resolved)
PASS       lane-merge-release-version-refused-elsewhere (waitingOnHuman)
PASS       lane-review-release-revise (resolved)
PASS       lane-review-revise (resolved)
PASS       lane-route-release-first-publish-needed-elsewhere (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       prepare-check-failed (waitingOnHuman)
PASS       prepare-failed (waitingOnHuman)
PASS       publish-note-check-failed (resolved)
PASS       publish-note-failed (resolved)
PASS       publish-note-note-published (resolved)
PASS       publish-note-revised (resolved)
PASS       resolved (resolved)
PASS       waiting-on-human (waitingOnHuman)
AMBIGUOUS  resolved: its checks also pass on lane-after-fix-fix-suffices-twice (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Followup: 1 of 47 pair(s) no path's trace takes, each on a covering route: RunLanes:childFailed
  unproved  Lane: 28 of 94 pair(s) no path's trace takes, each on a covering route: FixIssue:failed, Gate/Review:failed, LeaveWaiting/MarkWaiting:failed, ReleaseGate/ReviewRelease:failed, CommentRelease:failed, Gate/Judge:failed, LeaveWaiting/KeepWaiting:waitingKept, FixIssue:checkFailed, ReleaseGate/JudgeRelease:failed, FindVersionPr:checkFailed, KeepRelease:releaseKept, MergeIssue:failed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Followup/HandOff: dissolved into its parent: it shares 2 cell(s) inside while 6 cross it (a composite groups states that share cells)
EVENT   Followup/ReportStopped: stopReported → the end waitingOnHuman: sent as waitingOnHuman
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `prepare-check-failed` | `waitingOnHuman` | `Prepare` sends `checkFailed` back to `ReportStopped` once |
| `prepare-failed` | `waitingOnHuman` | `Prepare` sends `failed` back to `ReportStopped` once |
| `brief-lanes-check-failed` | `waitingOnHuman` | `BriefLanes` sends `checkFailed` back to `ReportStopped` once |
| `brief-lanes-failed` | `waitingOnHuman` | `BriefLanes` sends `failed` back to `ReportStopped` once |
| `draft-note-check-failed` | `resolved` | `DraftNote` sends `checkFailed` back to `Report` once |
| `draft-note-failed` | `resolved` | `DraftNote` sends `failed` back to `Report` once |
| `publish-note-note-published` | `resolved` | `PublishNote` sends `notePublished` back to `WaitingLeft` once |
| `publish-note-check-failed` | `resolved` | `PublishNote` sends `checkFailed` back to `Report` once |
| `publish-note-failed` | `resolved` | `PublishNote` sends `failed` back to `Report` once |
| `flag-ticket-labelled` | `waitingOnHuman` | `FlagTicket` sends `labelled` back to `Report` once |
| `flag-ticket-commented-instead` | `waitingOnHuman` | `FlagTicket` sends `commentedInstead` back to `Report` once |
| `flag-ticket-check-failed` | `waitingOnHuman` | `FlagTicket` sends `checkFailed` back to `Report` once |
| `flag-ticket-failed` | `waitingOnHuman` | `FlagTicket` sends `failed` back to `Report` once |
| `collect-revised` | `resolved` | the check sends a malformed answer back once: `Collect`, `Claim`, `Prepare`, `BriefLanes` |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint`, `DraftNote` |
| `publish-note-revised` | `resolved` | the check sends a malformed answer back once: `PublishNote` |
| `flag-ticket-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `FlagTicket` |
| `collect-failed` | `waitingOnHuman` | `Collect` sends `failed` |
| `claim-check-failed` | `waitingOnHuman` | `Claim` sends `checkFailed` |
| `claim-failed` | `waitingOnHuman` | `Claim` sends `failed` |
| `checkpoint-check-failed` | `resolved` | `Checkpoint` sends `checkFailed` |
| `checkpoint-failed` | `resolved` | `Checkpoint` sends `failed` |
| `lane-judge-critical-still-open-elsewhere` | `waitingOnHuman` | one Lane: loop `passes` spent, `Judge` sends `criticalStillOpen`, on the route of `flag-ticket-labelled` |
| `lane-judge-release-release-critical-open-elsewhere` | `waitingOnHuman` | one Lane: loop `releasePasses` spent, `JudgeRelease` sends `releaseCriticalOpen`, on the route of `flag-ticket-labelled` |
| `lane-judge-reverify-asked-twice` | `resolved` | one Lane: loop `passes` taken twice, on the route of `resolved` |
| `lane-judge-release-release-reverify-asked-twice` | `resolved` | one Lane: loop `releasePasses` taken twice, on the route of `resolved` |
| `lane-judge-human-needed-twice-elsewhere` | `waitingOnHuman` | one Lane: `Judge` sends `humanNeeded` back to `MarkWaiting` twice, on the route of `flag-ticket-labelled` |
| `lane-after-fix-fix-suffices-twice` | `resolved` | one Lane: `AfterFix` sends `fixSuffices` back to `MergeIssue` twice, on the route of `resolved` |
| `lane-merge-issue-merge-refused-twice-elsewhere` | `waitingOnHuman` | one Lane: `MergeIssue` sends `mergeRefused` back to `MarkWaiting` twice, on the route of `flag-ticket-labelled` |
| `lane-branch-blocked-lane-free-twice-elsewhere` | `waitingOnHuman` | one Lane: `BranchBlocked` sends `laneFree` back to `TakeIssue` twice, on the route of `flag-ticket-labelled` |
| `lane-apply-fixes-fix-stuck-elsewhere` | `waitingOnHuman` | one Lane: `ApplyFixes` sends `fixStuck`, on the route of `flag-ticket-labelled` |
| `lane-ask-branch-no-branch-given-elsewhere` | `waitingOnHuman` | one Lane: `AskBranch` sends `noBranchGiven`, on the route of `flag-ticket-labelled` |
| `lane-judge-release-release-fixes-asked` | `resolved` | one Lane: `JudgeRelease` sends `releaseFixesAsked`, on the route of `resolved` |
| `lane-judge-release-release-human-needed-elsewhere` | `waitingOnHuman` | one Lane: `JudgeRelease` sends `releaseHumanNeeded`, on the route of `flag-ticket-labelled` |
| `lane-fix-release-release-fix-stuck-elsewhere` | `waitingOnHuman` | one Lane: `FixRelease` sends `releaseFixStuck`, on the route of `flag-ticket-labelled` |
| `lane-route-release-first-publish-needed-elsewhere` | `waitingOnHuman` | one Lane: `RouteRelease` sends `firstPublishNeeded`, on the route of `flag-ticket-labelled` |
| `lane-merge-release-version-refused-elsewhere` | `waitingOnHuman` | one Lane: `MergeRelease` sends `versionRefused`, on the route of `flag-ticket-labelled` |
| `lane-confirm-publish-trust-missing-elsewhere` | `waitingOnHuman` | one Lane: `ConfirmPublish` sends `trustMissing`, on the route of `flag-ticket-labelled` |
| `lane-confirm-publish-not-served-elsewhere` | `waitingOnHuman` | one Lane: `ConfirmPublish` sends `notServed`, on the route of `flag-ticket-labelled` |
| `lane-mark-rest-failed-mark-rest-failed-elsewhere` | `waitingOnHuman` | one Lane: `MarkRestFailed` sends `markRestFailed`, on the route of `flag-ticket-labelled` |
| `lane-mark-rest-check-failed-mark-rest-check-failed-elsewhere` | `waitingOnHuman` | one Lane: `MarkRestCheckFailed` sends `markRestCheckFailed`, on the route of `flag-ticket-labelled` |
| `lane-fix-issue-revise` | `resolved` | one Lane: the check sends `FixIssue`'s malformed answer back once, on the route of `resolved` |
| `lane-review-revise` | `resolved` | one Lane: the check sends `Review`'s malformed answer back once, on the route of `resolved` |
| `lane-judge-revise` | `resolved` | one Lane: the check sends `Judge`'s malformed answer back once, on the route of `resolved` |
| `lane-apply-fixes-revise` | `resolved` | one Lane: the check sends `ApplyFixes`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-issue-revise` | `resolved` | one Lane: the check sends `MergeIssue`'s malformed answer back once, on the route of `resolved` |
| `lane-mark-waiting-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `MarkWaiting`'s malformed answer back once, on the route of `flag-ticket-labelled` |
| `lane-mark-rest-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `MarkRest`'s malformed answer back once, on the route of `flag-ticket-labelled` |
| `lane-find-version-pr-revise` | `resolved` | one Lane: the check sends `FindVersionPr`'s malformed answer back once, on the route of `resolved` |
| `lane-review-release-revise` | `resolved` | one Lane: the check sends `ReviewRelease`'s malformed answer back once, on the route of `resolved` |
| `lane-judge-release-revise` | `resolved` | one Lane: the check sends `JudgeRelease`'s malformed answer back once, on the route of `resolved` |
| `lane-fix-release-revise` | `resolved` | one Lane: the check sends `FixRelease`'s malformed answer back once, on the route of `resolved` |
| `lane-merge-release-revise` | `resolved` | one Lane: the check sends `MergeRelease`'s malformed answer back once, on the route of `resolved` |
| `lane-confirm-publish-revise` | `resolved` | one Lane: the check sends `ConfirmPublish`'s malformed answer back once, on the route of `resolved` |
| `lane-comment-release-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `CommentRelease`'s malformed answer back once, on the route of `flag-ticket-labelled` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |

Notes:
- path lane-apply-fixes-fix-stuck-twice dropped: not realizable by the generated data (RunLanes: Lane never sends ApplyFixes:fixStuck)
- path lane-apply-fixes-fix-stuck-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends ApplyFixes:fixStuck)
- path lane-ask-branch-branch-given-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-mark-rest-rest-marked-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:restMarked)
- path lane-mark-rest-rest-marked-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:restMarked)
- path lane-mark-rest-failed-mark-rest-failed-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRestFailed:markRestFailed)
- path lane-mark-rest-failed-mark-rest-failed-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRestFailed:markRestFailed)
- path lane-mark-rest-check-failed-mark-rest-check-failed-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRestCheckFailed:markRestCheckFailed)
- path lane-mark-rest-check-failed-mark-rest-check-failed-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRestCheckFailed:markRestCheckFailed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passes` | Do the three passes count the first review? | Yes: the three passes count the first review, so there is the first review and at most two re-verifications. A critical finding still open after the third pass leaves the pull request open, waiting on human. The text says 'at most three passes' but not whether the first counts; I read a pass as any gate review, which is also the more cautious limit. | assume | Lane loops passes and releasePasses (bound 2 after the first review), exhausted to MarkWaiting and CommentRelease |
| `noRootTicket` | When the human names a list of issues and no root ticket, where does the hand-off go? | Do not open a root ticket. Report to the human, leading with what is blocked on them, including the issue → pull request → release table, the findings fixed, the issues filed and the numbered Waiting on human list. Each blocked issue still carries its own 'Waiting on human:' comment, so the issues hold the state. A new ticket is something the process never asks for. | assume | Followup.RootNamed: listOnly goes to Report, which leads with the numbered waiting list; MarkWaiting, MarkRest and CommentRelease comment on what is blocked |
| `noBranchName` | When the human gives no other branch name for a blocked lane, what happens to its remaining issues? | The lane's remaining issues are left waiting on human (another branch name is needed because an open pull request blocks the branch). What already merged in that repository is still released through the normal gate and publish steps, and other lanes carry on. The text holds back only 'starting the rest of that lane', and every issue must end merged or waiting on human. | assume | Lane.AskBranch noBranchGiven, then MarkRest comments on each remaining issue, then TakeIssue goes on to the release when an issue merged |
| `layerOrder` | Lanes start all at once, yet lower layers merge and release first: what does a higher layer wait for? | Only its release waits for the lower layers' releases; all lanes start at once ('Start one background lane per repository, all at once'). In practice, if a higher-layer issue needs an unreleased lower-layer change to build or pass CI, that issue also waits for the lower release. If the lower release ends up waiting on human, only the higher-layer work that depends on it waits with it. | fact | RunLanes starts all lanes at once; the briefs of BriefLanes, FixIssue and MergeRelease carry the waits |
| `publishFailsOtherwise` | When the publish job fails, or npm does not serve the versions, for a reason other than a 404, who acts? | Re-run the failed jobs once if it looks like a flake, and file the flake ('Re-run only the failed jobs'). If npm is only slow to show the versions, wait and check again. If it still fails or the versions are not served, leave the release waiting on human with the failing job, the error and the next steps. A real defect found this way is filed as an issue in the project's tracker, not fixed by an improvised new lane. | assume | Lane.ConfirmPublish (one re-run, wait, file) and its notServed to CommentRelease |
| `laneStuck` | When a lane cannot bring an issue to green CI, or its merge is refused, what happens to the issue? | The issue is left waiting on human with the exact reason and steps, and the run does not stop: other lanes go on. Within the same repository the lane goes on only if no pull request is left open on the session branch. If one is open, the text applies: 'The lane then stops for that repository and hands back. Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request.' | fact | Lane.FixIssue stuck and MergeIssue mergeRefused to MarkWaiting; BranchBlocked asks for another branch only when a pull request is open |

## Outside systems and their fakes

- tracker: GitHub: the projects' issues, pull requests, checks and workflow runs, reached with gh; and the root repository with its process documents. Fake: a git repository in `fixtures/workspace`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.
- repositories: The projects' git repositories, checked out side by side, one folder per repository. Fake: a git repository in `fixtures/core`, `fixtures/app`, made by `fixtures/setup.sh`; agents reach it through the start parameter `checkouts`.
- npm: The npm registry that serves the released packages. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- Lanes are not split into batches of about seven issues; the lane works each issue in agent calls of its own, and releases after the last one: The split only keeps one agent's context small. One call per issue does that for any length, and the release still belongs to the end of the lane. (source: "Split a lane of more than about seven issues into sequential batches")
- Lower layers come first only through waits inside the agents' work: a release waits for the lower releases, and an issue for one it needs to build; independent issue pull requests merge in any order: Parallel children cannot be ordered among themselves; the owner confirmed that all lanes start at once and only the releases, and the work that depends on them, wait. (source: "so lower layers merge and release first")

## Assumptions and ambiguities

- The session claims every issue once the lanes are ordered, before any lane starts: The source says that the session claims, not when; claiming first keeps others off the issues. (source: "the session claims each issue")
- A repository with no version pull request ends its lane without a release: Not every repository publishes a package. (source: "### 5. Release each repository")
- Rules along the way (flakes, scope, shared container, waiting) stand in the briefs of the steps they apply to: They bind how the work is done and route nothing. (source: "## Along the way")

## Out of scope

- disable-model-invocation and the skill's front matter: It configures the source's own runtime. (source: "disable-model-invocation: true")
- Lanes have no Agent tool to launch a reviewer: The process itself starts the reviewer after each handback, so the reason does not arise. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | normal | medium | `collected`, `nothingToDo` |
| `Followup/Claim` | session | small | low | `claimed` |
| `Followup/Prepare` | session | normal | medium | `prepared` |
| `Followup/BriefLanes` | session | normal | medium | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/DraftNote` | session | normal | medium | `noteNotNeeded`, `noteDrafted` |
| `Followup/PublishNote` | session | normal | medium | `notePublished` |
| `Followup/FlagTicket` | session | small | low | `labelled`, `commentedInstead` |
| `Lane/FixIssue` | lane | big | high | `readyForGate`, `stuck` |
| `Lane/Review` | reviewer | big | high | `reviewed` |
| `Lane/Judge` | session | big | high | `cleared`, `fixesAsked`, `reverifyAsked`, `humanNeeded` |
| `Lane/ApplyFixes` | lane | big | high | `fixed`, `fixStuck` |
| `Lane/MergeIssue` | lane | small | medium | `merged`, `mergeRefused` |
| `Lane/MarkWaiting` | session | normal | medium | `markedWaiting` |
| `Lane/MarkRest` | session | small | low | `restMarked` |
| `Lane/FindVersionPr` | lane | normal | medium | `versionHandedBack`, `noRelease` |
| `Lane/ReviewRelease` | reviewer | big | high | `releaseReviewed` |
| `Lane/JudgeRelease` | session | big | high | `releaseCleared`, `releaseFixesAsked`, `releaseReverifyAsked`, `releaseHumanNeeded` |
| `Lane/FixRelease` | lane | big | high | `releaseFixed`, `releaseFixStuck` |
| `Lane/MergeRelease` | session | normal | medium | `versionMerged`, `versionRefused` |
| `Lane/ConfirmPublish` | session | normal | medium | `published`, `trustMissing`, `notServed` |
| `Lane/CommentRelease` | session | normal | medium | `releaseLeft` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4071 lines of JSON; 2 process(es), 42 leaves (22 agent), 49 states with composites;
- library: 122 generated files, 27179 lines; 59 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Shared as Run's shared data
  actor role_human as human
  Note over Followup: CollectIssues
  Followup->>Followup_agent: Collect (request, workspace)
  Followup_agent-->>Followup: Collect_rounds, lanes, rootTicket, setAside
  Followup->>Followup_agent: Claim (branch, lanes, workspace)
  Followup_agent-->>Followup: Claim_rounds, claims
  Followup->>Followup_agent: Prepare (checkouts, lanes)
  Followup_agent-->>Followup: Prepare_rounds, repositories
  Followup->>Followup_agent: BriefLanes (lane-brief.md, branch, lanes, repositories, sentBriefLanes, workspace)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds, humanNeededFor, laneInputs, sentBriefLanes
  loop each item of vars.laneInputs
    Followup->>+Lane: RunLanes spawns Lane (repo, checkout, issues, notes, brief, workspace, branch)
      Lane->>Lane_agent: FixIssue (lane-prompt.md, checkout, filed, issue, repo, workBranch, workspace)
      Lane_agent-->>Lane: FixIssue_rounds, blockNote, filed, headSha, newIssues, pr
      Lane->>Lane_agent: FindVersionPr (lane-prompt.md, checkout, repo)
      Lane_agent-->>Lane: FindVersionPr_rounds, blockNote, newPackages, noReleaseReason, release, releasePasses, releaseReviewedSha, versionPr, versionSha
      Lane->>Shared: HandBack writes rows/*.md
      Lane->>Shared: HandBack writes waiting/*.md
      Lane->>Shared: HandBack writes findings/*.md
      Lane->>Shared: HandBack writes filed/*.md
      Note over Lane: Gate
      Lane->>Lane_agent: Review (review.md, verdict.md, checkout, headSha, notes, pr, reviewedSha, sentReview, workspace)
      Lane_agent-->>Lane: review.md, Review_rounds, reviewedSha, sentReview
      Lane->>Lane_agent: Judge (review.md, verdict.md, filed, headSha, passes, pr, sentJudge, workspace)
      Lane_agent-->>Lane: verdict.md, Judge_rounds, blockNote, decision, filed, gateNote, newIssues, passes, sentJudge
      Lane->>Lane_agent: ApplyFixes (lane-prompt.md, verdict.md, checkout, filed, fixedFindings, headSha, pr, workBranch)
      Lane_agent-->>Lane: ApplyFixes_rounds, blockNote, filed, fixedFindings, headSha, newFixes, newIssues
      Note over Lane: again: Judge —reverifyAsked→ ApplyFixes
      Note over Lane: again: AfterFix —verifyAgain→ Review
      Note over Lane: LeaveWaiting
      Lane->>Lane_agent: MarkWaiting (verdict.md, blockNote, gateNote, issue, pr, remaining, results, waiting)
      Lane_agent-->>Lane: MarkWaiting_rounds, remaining, results, waiting, waitingSteps
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Lane->>Lane_agent: MarkRest (pr, unstarted, workBranch)
      Lane_agent-->>Lane: MarkRest_rounds, restComments
      Note over Lane: again: MarkWaiting —failed→ KeepWaiting
      Note over Lane: again: KeepWaiting —waitingKept→ BranchBlocked
      Note over Lane: ReleaseGate
      Lane->>Lane_agent: ReviewRelease (release-review.md, release-verdict.md, checkout, notes, releaseReviewedSha, sentReviewRelease, versionPr, versionSha, workspace)
      Lane_agent-->>Lane: release-review.md, ReviewRelease_rounds, releaseReviewedSha, sentReviewRelease
      Lane->>Lane_agent: JudgeRelease (release-review.md, release-verdict.md, filed, releasePasses, sentJudgeRelease, versionPr, versionSha, workspace)
      Lane_agent-->>Lane: release-verdict.md, JudgeRelease_rounds, blockNote, filed, newIssues, releaseBlock, releaseDecision, releasePasses, sentJudgeRelease
      Lane->>Lane_agent: FixRelease (lane-prompt.md, release-verdict.md, checkout, filed, fixedFindings, versionPr, versionSha)
      Lane_agent-->>Lane: FixRelease_rounds, blockNote, filed, fixedFindings, newFixes, newIssues, releaseBlock, versionSha
      Note over Lane: again: JudgeRelease —releaseReverifyAsked→ FixRelease
      Note over Lane: again: AfterReleaseFix —releaseVerifyAgain→ ReviewRelease
      Lane->>Lane_agent: CommentRelease (release-verdict.md, blockNote, checkout, newPackages, publishNote, releaseBlock, repo, versionPr, waiting)
      Lane_agent-->>Lane: CommentRelease_rounds, release, waiting, waitingSteps
      Lane->>Lane_agent: MergeIssue (verdict.md, headSha, issue, pr, remaining, results)
      Lane_agent-->>Lane: MergeIssue_rounds, blockNote, mergeSha, recordUrl, remaining, results
      Note over Lane: ReleaseRepository
      Lane->>Lane_agent: MergeRelease (release-verdict.md, notes, versionPr, versionSha)
      Lane_agent-->>Lane: MergeRelease_rounds, blockNote, mergeSha, recordUrl, releaseBlock
      Lane->>Lane_agent: ConfirmPublish (filed, mergeSha, repo, versionPr)
      Lane_agent-->>Lane: ConfirmPublish_rounds, filed, newIssues, publishNote, release, releaseBlock, versions
      Note over Lane: again: FixIssue —checkFailed→ LeaveWaiting
      Note over Lane: again: FixIssue —failed→ LeaveWaiting
      Note over Lane: again: FindVersionPr —noRelease→ HandBack
      Note over Lane: again: FindVersionPr —failed→ CommentRelease
      Note over Lane: again: Gate —checkFailed→ LeaveWaiting
      Note over Lane: again: Gate —failed→ LeaveWaiting
      Note over Lane: again: Gate —criticalStillOpen→ LeaveWaiting
      Note over Lane: again: Gate —humanNeeded→ LeaveWaiting
      Note over Lane: again: Gate —fixStuck→ LeaveWaiting
      Note over Lane: again: Gate —fixSuffices→ MergeIssue
      Note over Lane: again: LeaveWaiting —laneFree→ TakeIssue
      Note over Lane: again: LeaveWaiting —branchGiven→ TakeIssue
      Note over Lane: again: LeaveWaiting —restMarked→ TakeIssue
      Note over Lane: again: LeaveWaiting —markRestFailed→ TakeIssue
      Note over Lane: again: LeaveWaiting —markRestCheckFailed→ TakeIssue
      Note over Lane: again: ReleaseGate —checkFailed→ CommentRelease
      Note over Lane: again: ReleaseGate —failed→ CommentRelease
      Note over Lane: again: ReleaseGate —releaseCriticalOpen→ CommentRelease
      Note over Lane: again: ReleaseGate —releaseHumanNeeded→ CommentRelease
      Note over Lane: again: ReleaseGate —releaseFixStuck→ CommentRelease
      Note over Lane: again: ReleaseGate —releaseFixSuffices→ RouteRelease
      Note over Lane: again: CommentRelease —releaseLeft→ HandBack
      Note over Lane: again: CommentRelease —failed→ KeepRelease
      Note over Lane: again: MergeIssue —merged→ TakeIssue
      Note over Lane: again: MergeIssue —mergeRefused→ LeaveWaiting
      Note over Lane: again: MergeIssue —checkFailed→ LeaveWaiting
      Note over Lane: again: MergeIssue —failed→ LeaveWaiting
      Note over Lane: again: RouteRelease —firstPublishNeeded→ CommentRelease
      Note over Lane: again: KeepRelease —releaseKept→ HandBack
      Note over Lane: again: ReleaseRepository —versionRefused→ CommentRelease
      Note over Lane: again: ReleaseRepository —checkFailed→ CommentRelease
      Note over Lane: again: ReleaseRepository —failed→ CommentRelease
      Note over Lane: again: ReleaseRepository —published→ HandBack
      Note over Lane: again: ReleaseRepository —trustMissing→ CommentRelease
      Note over Lane: again: ReleaseRepository —notServed→ CommentRelease
    Lane-->>-Followup: laneResolved | laneWaiting (RunLanes joins)
  end
  Shared-->>Followup: Gather reads filed/*.md
  Shared-->>Followup: Gather reads findings/*.md
  Shared-->>Followup: Gather reads rows/*.md
  Shared-->>Followup: Gather reads waiting/*.md
  Followup->>Followup_agent: Checkpoint (progress.md, waiting.md, rootTicket, workspace)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: DraftNote (filed.md, findings.md, handoff.md, progress.md, waiting.md, sentDraftNote, workspace)
  Followup_agent-->>Followup: handoff.md, DraftNote_rounds, noteReason, sentDraftNote
  Followup->>Followup_agent: PublishNote (handoff.md, branch, rootTicket, workspace)
  Followup_agent-->>Followup: PublishNote_rounds, noteCommentUrl, noteUrl
  Followup->>Followup_agent: FlagTicket (waiting.md, rootTicket)
  Followup_agent-->>Followup: FlagTicket_rounds, flagRecord
  Note over Followup: again: CollectIssues —failed→ ReportStopped
  Note over Followup: again: Prepare —checkFailed→ ReportStopped
  Note over Followup: again: Prepare —failed→ ReportStopped
  Note over Followup: again: BriefLanes —checkFailed→ ReportStopped
  Note over Followup: again: BriefLanes —failed→ ReportStopped
  Note over Followup: again: RunLanes —lanesWaiting→ Gather
  Note over Followup: again: RunLanes —childFailed→ Gather
  Note over Followup: again: Checkpoint —checkFailed→ Report
  Note over Followup: again: Checkpoint —failed→ Report
  Note over Followup: again: DraftNote —checkFailed→ Report
  Note over Followup: again: DraftNote —failed→ Report
  Note over Followup: again: WaitingLeft —nothingWaits→ Report
  Note over Followup: again: PublishNote —notePublished→ WaitingLeft
  Note over Followup: again: PublishNote —checkFailed→ Report
  Note over Followup: again: PublishNote —failed→ Report
  Note over Followup: again: FlagTicket —labelled→ Report
  Note over Followup: again: FlagTicket —commentedInstead→ Report
  Note over Followup: again: FlagTicket —checkFailed→ Report
  Note over Followup: again: FlagTicket —failed→ Report
```

