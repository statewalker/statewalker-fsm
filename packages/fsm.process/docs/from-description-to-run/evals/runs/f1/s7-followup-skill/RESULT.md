# RESULT

Verified: 2 process(es) compiled by the Formalize3 compiler from `model.json` (3573 lines) into 120 files (21709 lines). 58 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Followup 47 pairs, 18 covering routes; Lane 112 pairs, 43 covering routes; 36 ms)
cases: ok (38 table leaves, 35186 cases, 31 from cases.json; 8982 ms)
  paths-needed: 38 crossings, 24 covered, 14 no path checks; keep 2 of 59 paths: lane-confirm-versions-versions-missing-elsewhere, real-resolved
  NEEDED      Followup: parameter sessionBranch of Lane (RunLanes → Lane/Prepare): no path checks it where it is used
  NEEDED      Lane: var position (Prepare, MarkDependency, Merge, CheckMerge, MarkWaiting → NextIssue, Fix, MarkDependency, Merge, CheckMerge, MarkWaiting, CheckBlocked): no path checks it where it is used
  NEEDED      Lane: var checkout (Prepare → Fix, FixCritical, Amend, OpenVersion, ConfirmVersions): no path checks it where it is used
  NEEDED      Lane: var ticket (NextIssue, CheckBlocked, AskBranch, OpenVersion → Fix, MarkDependency, Commission, Merge, CheckMerge, MarkWaiting, Recover, NoteUnposted): no path checks it where it is used
  NEEDED      Lane: var landing (NextIssue, CheckBlocked, AskBranch, OpenVersion → RouteLanding, MarkWaiting, CheckBlocked, Recover, NoteUnposted): no path checks it where it is used
  NEEDED      Lane: var reviewedSha (NextIssue, Judge, OpenVersion → Commission, Judge): no path checks it where it is used
  NEEDED      Lane: var reviewPasses (NextIssue, Judge, OpenVersion → Judge): no path checks it where it is used
  NEEDED      Lane: var newPackage (NextIssue, CheckBlocked, AskBranch, OpenVersion → RouteLanding, AskFirstPublish): no path checks it where it is used
  NEEDED      Lane: var headSha (NextIssue, Fix, FixCritical, Amend, CheckBlocked, AskBranch, OpenVersion → Commission, Review, Judge, Merge, CheckMerge, Recover, NoteUnposted, MergeVersion): no path checks it where it is used
  NEEDED      Lane: var mergeSha (Merge, CheckMerge, MergeVersion → ConfirmVersions, AskTrust): no path checks it where it is used
  NEEDED      Lane: file repository.md (Prepare → Fix, Recover, OpenVersion, MergeVersion, AskFirstPublish, AskTrust): no path checks it where it is used
  NEEDED      Lane: file reviewer-brief.md (Commission → Review): no path checks it where it is used
  NEEDED      Lane: file findings.md (Review → Judge): no path checks it where it is used
  NEEDED      Lane: file verdict.md (Judge → Commission, FixCritical, Amend, Merge, CheckMerge, MarkWaiting, Recover, MergeVersion): no path checks it where it is used
  branches: 14 decision branches, 14 taken by a path
PASS       brief-lanes-check-failed (waitingOnHuman)
PASS       brief-lanes-failed (waitingOnHuman)
PASS       checkpoint-check-failed (resolved)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-github-refused (resolved)
PASS       claim-check-failed (waitingOnHuman)
PASS       claim-failed (waitingOnHuman)
PASS       claim-partly-claimed (waitingOnHuman)
PASS       claim-revised (resolved)
PASS       collect-check-failed (notCollected)
PASS       collect-failed (notCollected)
PASS       collect-revised (resolved)
PASS       commit-note-check-failed (resolved)
PASS       commit-note-failed (resolved)
PASS       commit-note-github-refused (resolved)
PASS       commit-note-note-linked (resolved)
PASS       commit-note-revised (resolved)
PASS       draft-note-check-failed (resolved)
PASS       draft-note-failed (resolved)
PASS       draft-note-revised (resolved)
PASS       lane-amend-amended-twice (resolved)
PASS       lane-amend-github-refused-elsewhere (waitingOnHuman)
PASS       lane-ask-branch-branch-given-elsewhere (waitingOnHuman)
PASS       lane-ask-first-publish-github-refused-elsewhere (waitingOnHuman)
PASS       lane-ask-trust-github-refused-elsewhere (waitingOnHuman)
PASS       lane-check-blocked-last-left-open-elsewhere (waitingOnHuman)
PASS       lane-check-blocked-version-left-open-elsewhere (waitingOnHuman)
PASS       lane-check-merge-github-refused-elsewhere (waitingOnHuman)
PASS       lane-check-merge-merge-found-twice (resolved)
PASS       lane-check-merge-merge-missing-elsewhere (waitingOnHuman)
PASS       lane-commission-github-refused-elsewhere (waitingOnHuman)
PASS       lane-confirm-versions-github-refused-elsewhere (waitingOnHuman)
PASS       lane-confirm-versions-versions-missing-elsewhere (waitingOnHuman)
PASS       lane-fix-github-refused-elsewhere (waitingOnHuman)
PASS       lane-judge-github-refused-elsewhere (waitingOnHuman)
PASS       lane-judge-human-needed-elsewhere (waitingOnHuman)
PASS       lane-judge-passes-spent-elsewhere (waitingOnHuman)
PASS       lane-judge-reverify-twice-elsewhere (waitingOnHuman)
PASS       lane-mark-dependency-dependency-posted-twice-elsewhere (waitingOnHuman)
PASS       lane-mark-dependency-github-refused-elsewhere (waitingOnHuman)
PASS       lane-merge-github-refused (resolved)
PASS       lane-merge-version-github-refused-elsewhere (waitingOnHuman)
PASS       lane-merge-version-publish-refused-elsewhere (waitingOnHuman)
PASS       lane-note-unposted-release-unposted-elsewhere (waitingOnHuman)
PASS       lane-recover-github-refused-elsewhere (waitingOnHuman)
PASS       lane-review-github-refused-elsewhere (waitingOnHuman)
PASS       lane-route-landing-first-publish-needed-elsewhere (waitingOnHuman)
PASS       lane-route-landing-version-cleared (resolved)
PASS       mark-ticket-check-failed (waitingOnHuman)
PASS       mark-ticket-failed (waitingOnHuman)
PASS       mark-ticket-github-refused (waitingOnHuman)
PASS       mark-ticket-nothing-to-mark (waitingOnHuman)
PASS       mark-ticket-revised (waitingOnHuman)
PASS       not-collected (notCollected)
PASS       resolved (resolved)
PASS       run-lanes-lane-waiting (waitingOnHuman)
PASS       run-lanes-lanes-landed (resolved)
PASS       waiting-on-human (waitingOnHuman)
  unproved  Followup: 1 of 47 pair(s) no path's trace takes, each on a covering route: RunLanes:childFailed
  unproved  Lane: 49 of 112 pair(s) no path's trace takes, each on a covering route: Prepare:revise, Prepare:failed, Fix:revise, OpenVersion:revise, OpenVersion:failed, Prepare:checkFailed, Gate/Commission:revise, Gate/Commission:failed, Recover:revise, MarkDependency:revise, MarkDependency:failed, Gate/Review:revise …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Followup/ReportUncollected: uncollectedReported → the end notCollected: sent as notCollected
EVENT   Followup/ReportBlocked: blockedReported → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/ReportLanded: landedReported → the end resolved: sent as resolved
EVENT   Lane/ReportUnprepared: unpreparedShared → the end laneWaiting: sent as laneWaiting
EVENT   Lane/SettleLane: leftWaiting → the end laneWaiting: sent as laneWaiting
EVENT   Lane/SettleLane: allLanded → the end landed: sent as landed
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `not-collected` | `notCollected` | the shortest route to the end `notCollected` |
| `brief-lanes-check-failed` | `waitingOnHuman` | `BriefLanes` sends `checkFailed` back to `Summarize` once |
| `brief-lanes-failed` | `waitingOnHuman` | `BriefLanes` sends `failed` back to `Summarize` once |
| `run-lanes-lanes-landed` | `resolved` | `RunLanes` sends `lanesLanded` back to `Summarize` once |
| `run-lanes-lane-waiting` | `waitingOnHuman` | `RunLanes` sends `laneWaiting` back to `Summarize` once |
| `commit-note-note-linked` | `resolved` | `CommitNote` sends `noteLinked` back to `CheckWaiting` once |
| `commit-note-github-refused` | `resolved` | `CommitNote` sends `githubRefused` back to `CheckWaiting` once |
| `commit-note-check-failed` | `resolved` | `CommitNote` sends `checkFailed` back to `CheckWaiting` once |
| `commit-note-failed` | `resolved` | `CommitNote` sends `failed` back to `CheckWaiting` once |
| `collect-revised` | `resolved` | the check sends a malformed answer back once: `Collect`, `Checkpoint` |
| `claim-revised` | `resolved` | the check sends a malformed answer back once: `Claim`, `BriefLanes` |
| `draft-note-revised` | `resolved` | the check sends a malformed answer back once: `DraftNote` |
| `commit-note-revised` | `resolved` | the check sends a malformed answer back once: `CommitNote` |
| `mark-ticket-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `MarkTicket` |
| `collect-check-failed` | `notCollected` | `Collect` sends `checkFailed` |
| `collect-failed` | `notCollected` | `Collect` sends `failed` |
| `claim-partly-claimed` | `waitingOnHuman` | `Claim` sends `partlyClaimed` |
| `claim-check-failed` | `waitingOnHuman` | `Claim` sends `checkFailed` |
| `claim-failed` | `waitingOnHuman` | `Claim` sends `failed` |
| `checkpoint-github-refused` | `resolved` | `Checkpoint` sends `githubRefused` |
| `checkpoint-check-failed` | `resolved` | `Checkpoint` sends `checkFailed` |
| `checkpoint-failed` | `resolved` | `Checkpoint` sends `failed` |
| `draft-note-check-failed` | `resolved` | `DraftNote` sends `checkFailed` |
| `draft-note-failed` | `resolved` | `DraftNote` sends `failed` |
| `mark-ticket-nothing-to-mark` | `waitingOnHuman` | `MarkTicket` sends `nothingToMark` |
| `mark-ticket-github-refused` | `waitingOnHuman` | `MarkTicket` sends `githubRefused` |
| `mark-ticket-check-failed` | `waitingOnHuman` | `MarkTicket` sends `checkFailed` |
| `mark-ticket-failed` | `waitingOnHuman` | `MarkTicket` sends `failed` |
| `lane-judge-passes-spent-elsewhere` | `waitingOnHuman` | one Lane: loop `reviewPasses` spent, `Judge` sends `passesSpent`, on the route of `run-lanes-lane-waiting` |
| `lane-judge-reverify-twice-elsewhere` | `waitingOnHuman` | one Lane: loop `reviewPasses` taken twice, then left, on the route of `run-lanes-lane-waiting` |
| `lane-mark-dependency-dependency-posted-twice-elsewhere` | `waitingOnHuman` | one Lane: `MarkDependency` sends `dependencyPosted` back to `NextIssue` twice, on the route of `run-lanes-lane-waiting` |
| `lane-amend-amended-twice` | `resolved` | one Lane: `Amend` sends `amended` back to `RouteLanding` twice, on the route of `run-lanes-lanes-landed` |
| `lane-check-merge-merge-found-twice` | `resolved` | one Lane: `CheckMerge` sends `mergeFound` back to `NextIssue` twice, on the route of `run-lanes-lanes-landed` |
| `lane-fix-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `Fix` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-mark-dependency-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `MarkDependency` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-commission-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `Commission` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-review-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `Review` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-judge-human-needed-elsewhere` | `waitingOnHuman` | one Lane: `Judge` sends `humanNeeded`, on the route of `run-lanes-lane-waiting` |
| `lane-judge-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `Judge` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-amend-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `Amend` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-route-landing-first-publish-needed-elsewhere` | `waitingOnHuman` | one Lane: `RouteLanding` sends `firstPublishNeeded`, on the route of `run-lanes-lane-waiting` |
| `lane-route-landing-version-cleared` | `resolved` | one Lane: `RouteLanding` sends `versionCleared`, on the route of `run-lanes-lanes-landed` |
| `lane-merge-github-refused` | `resolved` | one Lane: `Merge` sends `githubRefused`, on the route of `run-lanes-lanes-landed` |
| `lane-check-merge-merge-missing-elsewhere` | `waitingOnHuman` | one Lane: `CheckMerge` sends `mergeMissing`, on the route of `run-lanes-lane-waiting` |
| `lane-check-merge-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `CheckMerge` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-check-blocked-version-left-open-elsewhere` | `waitingOnHuman` | one Lane: `CheckBlocked` sends `versionLeftOpen`, on the route of `run-lanes-lane-waiting` |
| `lane-check-blocked-last-left-open-elsewhere` | `waitingOnHuman` | one Lane: `CheckBlocked` sends `lastLeftOpen`, on the route of `run-lanes-lane-waiting` |
| `lane-recover-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `Recover` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-note-unposted-release-unposted-elsewhere` | `waitingOnHuman` | one Lane: `NoteUnposted` sends `releaseUnposted`, on the route of `run-lanes-lane-waiting` |
| `lane-ask-branch-branch-given-elsewhere` | `waitingOnHuman` | one Lane: `AskBranch` sends `branchGiven`, on the route of `run-lanes-lane-waiting` |
| `lane-merge-version-publish-refused-elsewhere` | `waitingOnHuman` | one Lane: `MergeVersion` sends `publishRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-merge-version-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `MergeVersion` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-confirm-versions-versions-missing-elsewhere` | `waitingOnHuman` | one Lane: `ConfirmVersions` sends `versionsMissing`, on the route of `run-lanes-lane-waiting` |
| `lane-confirm-versions-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `ConfirmVersions` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-ask-first-publish-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `AskFirstPublish` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |
| `lane-ask-trust-github-refused-elsewhere` | `waitingOnHuman` | one Lane: `AskTrust` sends `githubRefused`, on the route of `run-lanes-lane-waiting` |

Notes:
- no writer of claimGap before it is read
- no writer of waiting before it is read
- path run-lanes-child-failed dropped: not realizable by the generated data (RunLanes: Lane has no agent on its way to fail)
- path lane-check-blocked-last-left-open-twice dropped: not realizable by the generated data (RunLanes: Lane never sends CheckBlocked:lastLeftOpen)
- path lane-check-blocked-last-left-open-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends CheckBlocked:lastLeftOpen)
- path lane-ask-branch-branch-given-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-refused-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchRefused)
- path lane-ask-branch-branch-refused-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchRefused)
- path lane-confirm-versions-versions-missing-twice dropped: not realizable by the generated data (RunLanes: Lane never sends ConfirmVersions:versionsMissing)
- path lane-confirm-versions-versions-missing-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends ConfirmVersions:versionsMissing)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passes` | Is the first review one of the "at most three passes"? | Yes: one review and at most two re-verifications. The text calls a re-verification a "pass" ("A re-verification pass reviews only the fix diff"), so I count the first review as pass one, and the tighter bound stops a critical finding from looping. | assume | Lane loop reviewPasses: bound 2 re-verifications after the first review, then passesSpent to MarkWaiting. |
| `agent-failure:Lane.steps[Prepare,Fix,Commission,Review,Judge,FixCritical,Amend,Merge,MarkWaiting,OpenVersion,MergeVersion,ConfirmVersions,AskFirstPublish,AskTrust].next.failed` | when an agent step of Lane fails or cannot give a valid answer, the whole run ends failed, and the parent's spawn fails with it: is that right for each, or does one keep what was done (a report, a hand-off)? Prepare (after acting on github); Fix (after acting on github); Commission (after acting on github); Review (after acting on github); Judge (after acting on github); FixCritical (after acting on github); … | None of these should fail the whole run; keep what was done, since each issue ends "merged and closed, or waiting on human with the exact steps the human must take". Prepare: report the repository's issues as not started, with the reason. Fix, Commission, Review, Judge, FixCritical, Amend, Merge: mark the current issue Waiting on human, saying what exists (branch, pull request, head SHA) and what to do next; leave any open pull request open, stop the lane, and report the rest as not started. Nothing merges without a completed review and judgement, and after a failed Merge check on GitHub whether it did merge. MarkWaiting: put the waiting item and its steps in the lane's handback and the final report. OpenVersion, MergeVersion, ConfirmVersions: merged issues stay merged; report the release as waiting on human with the remaining steps (check whether the version pull request merged and what npm serves). AskFirstPublish, AskTrust: put the same human steps in the handback and final report, and leave the version pull request as it is. In every case the other lanes continue and the hand-off is still made. | assume | Lane: failed and checkFailed of Prepare go to ReportUnprepared; of Fix, the Gate steps, OpenVersion, MergeVersion and ConfirmVersions to Recover, which comments and stops the lane; of Merge to CheckMerge first; of MarkWaiting, AskFirstPublish and AskTrust to NoteUnposted, which keeps the steps in the hand-back. |
| `noRootTicket` | When the human names a list of issues and no root ticket, where do the checkpoint, the handoff note's link and the ready-for-human mark go? | Nowhere: only the report to the human is made. It carries the same table and numbered Waiting on human list, and each blocked issue already has its own "Waiting on human" comment, so no ticket needs to be invented or overloaded. | assume | Followup: Checkpoint noTicket and MarkTicket nothingToMark lead to the report alone. |
| `system-failure:roles.github` | what does the process do when github refuses or is down? 12 steps reach it with one outcome and no failure route: Followup/Claim, Followup/CommitNote, Lane/Prepare, Lane/Fix, Lane/Commission, … | This is practice, not text. Retry a transient failure a few times with backoff, and before repeating a write (claim, comment, pull request, merge) check whether it already took effect. A refusal such as missing permission is not retried. If GitHub still refuses or is down, do not merge or assume success: stop the affected issue or repository, report it as waiting on human with the failed action and the steps left, carry on with whatever is unaffected, and always give the human the final report, even if nothing can be posted. | fact | Role github, failure githubRefused: an outcome of each step reaching it (Claim: its unclaimed list), with the retry rule in the briefs, routed to Recover, CheckMerge, NoteUnposted, ReportUnprepared, ReportUncollected or on to the report. |
| `noBranch` | When the human gives no other branch name for a blocked lane, what happens to the rest of its issues? | The lane goes on to release what merged, then hands back, and its remaining issues are reported as not started, waiting on the human for a branch name. Finished fixes should ship, and the version pull request does not need the blocked lane branch and still goes through the gate. | assume | Lane AskBranch: branchRefused goes to OpenVersion; HandBack lists the rest as not started, and waitingList asks for a branch name. |
| `agent-failure:Followup.steps[Collect,Claim,Checkpoint,CommitNote,MarkTicket].next.failed` | when an agent step of Followup fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Collect (after acting on github); Claim (after acting on github); Checkpoint (after acting on github); CommitNote (after acting on github); MarkTicket (after acting on github) | Collect: ending the run as failed is right, since no work yet needs keeping; report the reason. Claim: set that issue aside with a stated reason and carry on with the others; never work an issue whose claim did not succeed. Checkpoint, CommitNote, MarkTicket: do not fail the run, because the merges and releases already happened; still report to the human with the table and Waiting on human list, and name what could not be posted or committed so they can do it. | assume | Followup: Collect goes to ReportUncollected and the end notCollected; Claim partlyClaimed sets the unclaimed issues aside, and with no claim at all no lane starts; Checkpoint, CommitNote and MarkTicket go on to the reports, which name what was not posted, committed or marked. |
| `releaseWithOpenPr` | Does a repository still release what merged when the pull request of its last issue is left open? | Yes: the version pull request goes through the gate and is released. It contains only what merged, so finished fixes need not wait for the open pull request. The step 5 exceptions (a brand-new package, a missing trusted publisher) still apply. | assume | Lane CheckBlocked: lastLeftOpen goes to OpenVersion, then the Gate; RouteLanding and MergeVersion keep the step 5 exceptions. |
| `child-failure:Followup/RunLanes.next.childFailed` | when one Lane child fails, what happens to the others and to Followup? Today the whole run fails | The other lanes run to completion and Followup still does the checkpoint and hand-off. The failed lane's issues are reported in their actual state (merged, waiting on human, or not started). A higher-layer issue that depends on the failed lane's unreleased change is reported as waiting on human, not merged against a missing version. | assume | Followup RunLanes: childFailed goes to the hand-off, where Summarize gives a lane with no result its own Waiting on human lines; every agent failure in a lane is routed, so its hand-back tells each issue's actual state; Lane Fix: dependencyMissing goes to MarkDependency, which leaves an issue that needs an unreleased change waiting on the human. |
| `notServed` | What happens when the publish job is green but npm view does not show the new versions? | It is left waiting on the human, with the missing versions named. As practice (not text), npm can lag a few minutes, so re-check for a bounded time (about 10 minutes, in a background until-loop) before declaring it. | assume | Lane ConfirmVersions: asks npm again for about 10 minutes, then versionsMissing goes to MarkWaiting. |

## Outside systems and their fakes

- github: The repositories, their issue trackers, pull requests and CI, reached with gh and git. Fake: a git repository in `fixtures/workspace`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.
- npm: The npm registry the repositories publish their packages to. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- Lower layers merge and release first: The lanes run at the same time and the model cannot order steps between parallel children. The lanes are listed in layer order, and an issue that needs another repository's unreleased change waits for that release or is left waiting on the human; other issues do not wait. (source: "Order the repositories by layer, using the project table in `docs/projects.md`, so lower layers merge and release first.")
- A lane of more than about seven issues is not split into batches: The lane is a process that calls its agent once per issue, in sequence, so no agent's context holds more than one issue whatever the lane's length. The release comes after the last issue, as the last batch would do it. (source: "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release.")
- Reviewers return their findings in a file, findings.md, instead of the text of their final message: Steps hand each other files and values; the session reads the same text there. (source: "subagents return their findings as text in their final message")
- Each repository is prepared at the start of its own lane, not all of them before the first lane starts: The preparation is work per repository, which only a child process can do; each lane still starts its first issue after its own repository is prepared. (source: "For each repository:")
- That the other lanes run to completion when a lane fails is not a rule of the model: The model only routes a failed child to the hand-off. So that it does not come to that, a lane routes the failure of each of its agent steps to its own hand-back, and ends waiting on the human instead of failed. (source: "Start one background lane per repository, all at once.")

## Assumptions and ambiguities

- When every issue is set aside no lane starts, and the run goes straight to the hand-off: There is nothing to work, and the human still has to be told the reasons. (source: "or is set aside with a stated reason")
- A lane with no version pull request ends without a release: A repository where nothing merged, or that publishes nothing, has no version pull request to hand back. (source: "A lane's last step hands back its repository's version pull request")
- Comments about a release go on the version pull request: The source names the comments but not where they go; the version pull request is what waits. (source: "Comment `Waiting on human: first publish of <package>`")
- The session claims all the issues once they are sorted into lanes, before any lane starts: The source says that the session claims each issue, not when; an issue set aside is not claimed. (source: "the session claims each issue")
- A failed lane brief or handoff note does not fail the run: the hand-off goes on without it: The owner's answers keep what was done and always give the human the report; these two steps were not asked about. (source: "report the same to the human")

## Out of scope

- The skill's front matter and its remark that it repeats none of the documents: They describe the skill's file, not work to do. (source: "This skill repeats none of them.")
- Why the session runs the gate: lanes have no Agent tool: A reason, not a step: in the model the session and the reviewer are steps of their own, which no lane launches. (source: "because lanes have no Agent tool to launch a reviewer")
- The 10-minute limit of foreground pollers: A fact about the source's own runtime; the briefs of the steps that wait ask for a background until-loop. (source: "Pollers in the foreground hit the 10-minute limit.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | normal | medium | `collected`, `allSetAside`, `githubRefused` |
| `Followup/Claim` | session | small | low | `claimed`, `partlyClaimed`, `githubRefused` |
| `Followup/BriefLanes` | session | normal | medium | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed`, `noTicket`, `githubRefused` |
| `Followup/DraftNote` | session | normal | medium | `noteUnneeded`, `noteDrafted` |
| `Followup/CommitNote` | session | small | low | `noteLinked`, `githubRefused` |
| `Followup/MarkTicket` | session | small | low | `ticketMarked`, `nothingToMark`, `githubRefused` |
| `Lane/Prepare` | session | normal | medium | `prepared`, `githubRefused` |
| `Lane/Fix` | lane | big | high | `handedBack`, `githubRefused`, `dependencyMissing` |
| `Lane/MarkDependency` | session | small | low | `dependencyPosted`, `githubRefused` |
| `Lane/Commission` | session | normal | medium | `commissioned`, `githubRefused` |
| `Lane/Review` | reviewer | big | medium | `reviewed`, `githubRefused` |
| `Lane/Judge` | session | big | high | `clean`, `fixFirst`, `reverify`, `humanNeeded`, `githubRefused` |
| `Lane/FixCritical` | lane | big | high | `criticalFixed`, `githubRefused` |
| `Lane/Amend` | lane | normal | medium | `amended`, `githubRefused` |
| `Lane/Merge` | lane | small | low | `merged`, `githubRefused` |
| `Lane/CheckMerge` | session | small | low | `mergeFound`, `mergeMissing`, `githubRefused` |
| `Lane/MarkWaiting` | session | small | low | `waitingPosted`, `githubRefused` |
| `Lane/Recover` | session | normal | medium | `failurePosted`, `githubRefused` |
| `Lane/OpenVersion` | lane | small | low | `versionHandedBack`, `newPackageHandedBack`, `nothingToRelease`, `githubRefused` |
| `Lane/MergeVersion` | session | normal | medium | `jobGreen`, `publishRefused`, `githubRefused` |
| `Lane/ConfirmVersions` | session | small | low | `versionsServed`, `versionsMissing`, `githubRefused` |
| `Lane/AskFirstPublish` | session | small | low | `firstPublishAsked`, `githubRefused` |
| `Lane/AskTrust` | session | small | low | `trustAsked`, `githubRefused` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3573 lines of JSON; 2 process(es), 38 leaves (24 agent), 42 states with composites;
- library: 120 generated files, 21709 lines; 58 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Lane as Lane
  participant Lane_agent as Lane agent
  actor role_human as human
  Followup->>Followup_agent: Collect (request, workspace)
  Followup_agent-->>Followup: Collect_rounds, claimGap, excluded, failedAction, lanes, namedTicket, rootTicket, setAside, stopReason, waiting
  Followup->>Followup_agent: Claim (lanes, sessionBranch, setAside, workspace)
  Followup_agent-->>Followup: Claim_rounds, claimGap, claims, failedAction, lanes, setAside, unclaimed
  Note over Followup: HandOff
  Shared-->>Followup: Summarize reads lanes/*.md
  Followup->>Followup_agent: Checkpoint (progress.md, rootTicket, workspace)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl, failedAction
  Followup->>Followup_agent: DraftNote (handoff.md, progress.md, rootTicket, workspace)
  Followup_agent-->>Followup: handoff.md, DraftNote_rounds
  Followup->>Followup_agent: CommitNote (handoff.md, rootTicket, sessionBranch, workspace)
  Followup_agent-->>Followup: CommitNote_rounds, failedAction, noteUrl
  Followup->>Followup_agent: MarkTicket (progress.md, rootTicket)
  Followup_agent-->>Followup: MarkTicket_rounds, failedAction, ticketMark
  Note over Followup: again: Checkpoint —githubRefused→ DraftNote
  Note over Followup: again: Checkpoint —checkFailed→ DraftNote
  Note over Followup: again: Checkpoint —failed→ DraftNote
  Note over Followup: again: DraftNote —noteUnneeded→ CheckWaiting
  Note over Followup: again: DraftNote —checkFailed→ CheckWaiting
  Note over Followup: again: DraftNote —failed→ CheckWaiting
  Note over Followup: again: CommitNote —noteLinked→ CheckWaiting
  Note over Followup: again: CommitNote —githubRefused→ CheckWaiting
  Note over Followup: again: CommitNote —checkFailed→ CheckWaiting
  Note over Followup: again: CommitNote —failed→ CheckWaiting
  Note over Followup: again: MarkTicket —nothingToMark→ ReportBlocked
  Note over Followup: again: MarkTicket —githubRefused→ ReportBlocked
  Note over Followup: again: MarkTicket —checkFailed→ ReportBlocked
  Note over Followup: again: MarkTicket —failed→ ReportBlocked
  Followup->>Followup_agent: BriefLanes (lane-brief.md, lanes, workspace)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds
  loop each item of vars.lanes
    Followup->>+Lane: RunLanes spawns Lane (repo, issues, notes, laneBrief, sessionBranch, cloud, workspace)
      Lane->>Lane_agent: Prepare (repository.md, cloud, repo, sessionBranch, workspace)
      Lane_agent-->>Lane: repository.md, Prepare_rounds, branch, checkout, failedAction, filedIssues, fixedFindings, position, release, results, waitReason, waitingList
      Lane->>Shared: ReportUnprepared writes lanes/*.md
      Lane->>Lane_agent: Fix (repository.md, branch, checkout, filedIssues, laneBrief, notes, position, repo, ticket, workspace)
      Lane_agent-->>Lane: Fix_rounds, blockReason, ciConclusion, failedAction, filedIssues, headSha, pullRequest, waitReason
      Lane->>Lane_agent: OpenVersion (repository.md, checkout, laneBrief, repo, results)
      Lane_agent-->>Lane: OpenVersion_rounds, ciConclusion, failedAction, headSha, landing, newPackage, pullRequest, reviewPasses, reviewedSha, ticket, unpublishedPackage, waitReason
      Note over Lane: Gate
      Lane->>Lane_agent: Commission (reviewer-brief.md, verdict.md, headSha, notes, pullRequest, repo, reviewedSha, ticket, workspace)
      Lane_agent-->>Lane: reviewer-brief.md, Commission_rounds, failedAction, waitReason
      Lane->>Lane_agent: Review (findings.md, reviewer-brief.md, headSha, pullRequest, repo, workspace)
      Lane_agent-->>Lane: findings.md, Review_rounds, failedAction, waitReason
      Lane->>Lane_agent: Judge (findings.md, verdict.md, filedIssues, headSha, pullRequest, reviewPasses, reviewedSha, workspace)
      Lane_agent-->>Lane: verdict.md, Judge_rounds, blockReason, failedAction, filedIssues, reviewPasses, reviewedSha, waitReason
      Lane->>Lane_agent: Amend (verdict.md, branch, checkout, fixedFindings, laneBrief, pullRequest)
      Lane_agent-->>Lane: Amend_rounds, ciConclusion, failedAction, fixedFindings, headSha, waitReason
      Lane->>Lane_agent: FixCritical (verdict.md, branch, checkout, fixedFindings, laneBrief, pullRequest)
      Lane_agent-->>Lane: FixCritical_rounds, ciConclusion, failedAction, fixedFindings, headSha, waitReason
      Note over Lane: again: FixCritical —criticalFixed→ Commission
      Lane->>Lane_agent: Recover (repository.md, verdict.md, branch, headSha, issues, landing, pullRequest, results, ticket, waitReason, waitingList)
      Lane_agent-->>Lane: Recover_rounds, failedAction, results, waitReason, waitingComment, waitingList
      Lane->>Lane_agent: MarkDependency (position, results, ticket, waitReason, waitingList)
      Lane_agent-->>Lane: MarkDependency_rounds, failedAction, position, results, waitReason, waitingComment, waitingList
      Lane->>Shared: HandBack writes lanes/*.md
      Lane->>Lane_agent: MarkWaiting (verdict.md, landing, position, pullRequest, results, ticket, waitReason, waitingList)
      Lane_agent-->>Lane: MarkWaiting_rounds, failedAction, position, results, waitReason, waitingComment, waitingList
      Lane->>Lane_agent: Merge (verdict.md, headSha, position, pullRequest, results, ticket)
      Lane_agent-->>Lane: Merge_rounds, failedAction, mergeSha, position, results, waitReason
      Lane->>Lane_agent: AskFirstPublish (repository.md, newPackage, pullRequest, waitReason, waitingList)
      Lane_agent-->>Lane: AskFirstPublish_rounds, failedAction, waitReason, waitingComment, waitingList
      Lane->>Lane_agent: MergeVersion (repository.md, verdict.md, headSha, pullRequest)
      Lane_agent-->>Lane: MergeVersion_rounds, failedAction, mergeSha, waitReason
      Lane->>Lane_agent: CheckMerge (verdict.md, headSha, position, pullRequest, results, ticket, waitReason)
      Lane_agent-->>Lane: CheckMerge_rounds, failedAction, mergeSha, position, results, waitReason
      Lane->>Lane_agent: ConfirmVersions (checkout, mergeSha, pullRequest)
      Lane_agent-->>Lane: ConfirmVersions_rounds, blockReason, failedAction, release, versions, waitReason
      Lane->>Lane_agent: AskTrust (repository.md, mergeSha, pullRequest, repo, waitReason, waitingList)
      Lane_agent-->>Lane: AskTrust_rounds, failedAction, waitReason, waitingComment, waitingList
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Note over Lane: again: Prepare —checkFailed→ ReportUnprepared
      Note over Lane: again: Prepare —failed→ ReportUnprepared
      Note over Lane: again: Fix —checkFailed→ Recover
      Note over Lane: again: Fix —failed→ Recover
      Note over Lane: again: OpenVersion —versionHandedBack→ Gate
      Note over Lane: again: OpenVersion —newPackageHandedBack→ Gate
      Note over Lane: again: OpenVersion —githubRefused→ Recover
      Note over Lane: again: OpenVersion —checkFailed→ Recover
      Note over Lane: again: OpenVersion —failed→ Recover
      Note over Lane: again: Gate —githubRefused→ Recover
      Note over Lane: again: Gate —checkFailed→ Recover
      Note over Lane: again: Gate —failed→ Recover
      Note over Lane: again: Gate —humanNeeded→ MarkWaiting
      Note over Lane: again: Gate —amended→ RouteLanding
      Note over Lane: again: Recover —failurePosted→ HandBack
      Note over Lane: again: Recover —checkFailed→ NoteUnposted
      Note over Lane: again: Recover —failed→ NoteUnposted
      Note over Lane: again: MarkDependency —dependencyPosted→ NextIssue
      Note over Lane: again: MarkDependency —githubRefused→ NoteUnposted
      Note over Lane: again: MarkDependency —checkFailed→ NoteUnposted
      Note over Lane: again: MarkDependency —failed→ NoteUnposted
      Note over Lane: again: MarkWaiting —githubRefused→ NoteUnposted
      Note over Lane: again: MarkWaiting —checkFailed→ NoteUnposted
      Note over Lane: again: MarkWaiting —failed→ NoteUnposted
      Note over Lane: again: NoteUnposted —issueUnposted→ HandBack
      Note over Lane: again: NoteUnposted —releaseUnposted→ HandBack
      Note over Lane: again: Merge —merged→ NextIssue
      Note over Lane: again: Merge —checkFailed→ CheckMerge
      Note over Lane: again: Merge —failed→ CheckMerge
      Note over Lane: again: AskFirstPublish —firstPublishAsked→ HandBack
      Note over Lane: again: AskFirstPublish —githubRefused→ NoteUnposted
      Note over Lane: again: AskFirstPublish —checkFailed→ NoteUnposted
      Note over Lane: again: AskFirstPublish —failed→ NoteUnposted
      Note over Lane: again: MergeVersion —githubRefused→ Recover
      Note over Lane: again: MergeVersion —checkFailed→ Recover
      Note over Lane: again: MergeVersion —failed→ Recover
      Note over Lane: again: CheckBlocked —versionLeftOpen→ HandBack
      Note over Lane: again: CheckBlocked —lastLeftOpen→ OpenVersion
      Note over Lane: again: CheckMerge —mergeFound→ NextIssue
      Note over Lane: again: CheckMerge —mergeMissing→ Recover
      Note over Lane: again: CheckMerge —githubRefused→ NoteUnposted
      Note over Lane: again: CheckMerge —checkFailed→ NoteUnposted
      Note over Lane: again: CheckMerge —failed→ NoteUnposted
      Note over Lane: again: ConfirmVersions —versionsServed→ HandBack
      Note over Lane: again: ConfirmVersions —versionsMissing→ MarkWaiting
      Note over Lane: again: ConfirmVersions —githubRefused→ Recover
      Note over Lane: again: ConfirmVersions —checkFailed→ Recover
      Note over Lane: again: ConfirmVersions —failed→ Recover
      Note over Lane: again: AskTrust —trustAsked→ HandBack
      Note over Lane: again: AskTrust —githubRefused→ NoteUnposted
      Note over Lane: again: AskTrust —checkFailed→ NoteUnposted
      Note over Lane: again: AskTrust —failed→ NoteUnposted
      Note over Lane: again: AskBranch —branchGiven→ NextIssue
      Note over Lane: again: AskBranch —branchRefused→ OpenVersion
    Lane-->>-Followup: laneWaiting | landed (RunLanes joins)
  end
  Note over Followup: again: Collect —checkFailed→ ReportUncollected
  Note over Followup: again: Collect —failed→ ReportUncollected
  Note over Followup: again: Claim —partlyClaimed→ BriefLanes
  Note over Followup: again: Claim —githubRefused→ HandOff
  Note over Followup: again: Claim —checkFailed→ HandOff
  Note over Followup: again: Claim —failed→ HandOff
  Note over Followup: again: BriefLanes —checkFailed→ HandOff
  Note over Followup: again: BriefLanes —failed→ HandOff
  Note over Followup: again: RunLanes —lanesLanded→ HandOff
  Note over Followup: again: RunLanes —laneWaiting→ HandOff
  Note over Followup: again: RunLanes —childFailed→ HandOff
```

