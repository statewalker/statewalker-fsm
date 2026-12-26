# RESULT: Follow-up

The skill became two processes. `FollowUp` is the session's run: it collects the issues into lanes, prepares the repositories, writes the brief, starts one `Lane` per repository at once, gathers the results and hands off. `Lane` works one repository: each issue is claimed, fixed, passed through the merge gate and merged, or left waiting on the human with exact steps; then the version pull request passes the same gate and is released. Every leaf is an events table; there is no trigger or handler code.

Ends of `FollowUp`: `landed` (nothing waits), `waitingOnHuman` (something does, first in `report.md`), `nothingToDo` (every issue set aside), `checkFailed` and `failed` (the preparation did not finish, nothing claimed).

## Checks

| check | result |
| --- | --- |
| `validate --strict` | `valid: FollowUp, Lane`, no warning (18 runs) |
| `check.sh --routes --cases` | `routes: ok`, `cases: ok` (32 table leaves, 84 hand cases; 15 runs) |
| `check.sh --mapping` | `MAPPING.md: ok` (8 runs) |
| `check.sh --paths-needed` | 58 crossings, all `NEEDED`, as expected: this folder has no paths of its own (`paths/smoke.json` is the shell's) |

**The shell's smoke path fails, on its route only.** The run ends on `landed`, as expected, but `paths/smoke.json` also demands a route built from the chart's keys alone, which no data can take: `Progress:noTicket` (no root ticket) followed by `Closing:ticketTurn` (a root ticket is given), and `HandoffMissed:missed` followed by `Report:landed` (a missed step always ends on `waitingOnHuman`). The rules exclude both on purpose, so nothing was changed for it.

The library was also run whole with its stand-ins, in scratch copies that are not part of this folder (a poll of 2 s instead of 20 s in the later ones, stand-ins or parameters changed for all but the first row):

| trial | end | what it went through |
| --- | --- | --- |
| the ordinary run (`fixtures/smoke-params.json`) | `landed` | two lanes, a high finding fixed before the merge, the higher layer waiting for the lower one, both releases |
| a critical finding that stays open | `waitingOnHuman` | three review passes, the branch question asked again for the same name, then answered; an issue claimed by someone else |
| a critical finding fixed on the first pass, a clean second pass | `landed` | the record at the merge still holds the critical fix's row and gate line |
| the lower layer not settled within the looks allowed (`maxLooks` 0) | `waitingOnHuman` | `lowerLate`: the pull request left open with its comment |
| a critical finding that stays open, the branch question declined (run before the review's changes) | `waitingOnHuman` | the rest of the lane listed as waiting |
| an issue merged, the next pull request left open, the branch question declined with a third issue left | `waitingOnHuman` | the open pull request, the third issue and the release of the merged one are all on the waiting list |
| npm refuses an existing package; a brand-new package; a comment that cannot be posted; a Wayfinder ticket | `waitingOnHuman` | `trustMissing`, `brandNew`, `Unposted`, the ticket's mark corrected once |

No real agent has run any prompt. The stand-ins show that the routes and data fit together, not that an agent does the work well.

## Next step: the real agent

`paths/real-critical.json` would be the path: one repository, two issues, the first with a hole a reviewer can find, so that it goes through `Judge`, `Fix` and `Review` again, then the release. It first needs fakes this folder does not have: a `gh` (issues, comments, pull requests, checks, merge with an expected head), an `npm` (`view`, `trust`) and a git origin per repository.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the four documents, `docs/projects.md`, `docs/process/handoffs.md` | `projectRoot` | `fixtures/project/docs/`: short texts written from what the source says of them; the severity names, the record row and the claim format in them are assumed |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `skillFolder` | `fixtures/skill/`, short texts likewise |
| trackers, code hosts, CI, npm | reached by the agents' tools | none: only the stand-ins' rows |

## Departures: what the tables cannot check

1. **The order of the issues within a lane** (bugs first, then what others build on, then the number). A table cannot compare neighbours in a list. `Collect` returns each issue's type and what its place rests on; only later changes to that order are refused (`Brief`).
2. **The order of repositories.** `layer` is the agent's reading of `docs/projects.md`; what lands first follows from it.
3. **Facts only an outside system shows** (a claim, green CI, a merge, a posted comment, npm's answer) are checked through what the agent returns: a URL, a commit hash, a state.
4. **The form of the record.** The rules check that `verdict.md` names this pull request and head, and holds the record row and gate line of each fix word for word. Whether a row has the columns `docs/process/merging.md` asks for is the agent's.
5. **The wait for lower layers** is a poll every twenty seconds, at most `maxLooks` times per pull request.

## Decisions where the source is open

No question was asked. These are the readings taken; the first three are the ones worth the owner's look.

| point | reading |
| --- | --- |
| lanes start "all at once", yet "lower layers merge and release first" | every lane works at once; its first landing waits until the lanes of lower layers have settled. So a lower lane waiting for a branch name holds the higher ones, for at most `maxLooks` looks per pull request (1440, eight hours: the figure is assumed, the source gives none). Then the pull request is left open, waiting on the human with its steps |
| a lower layer settles without its release (it waits on the human) | the higher layers go on; nothing checks whether they need the version that is missing |
| the lane stops on an open pull request | with issues left, the human is asked for a branch; declined, the rest waits, and so does the release of what already merged: the human gets it as an item of its own, with the steps. With none left, the release goes on, since the version pull request has its own branch |
| the record posted at the merge | the rows and gate lines of the fixes of every pass, not only the last (`record.md`) |
| "at most three passes" | three reviews in all, the first included |
| a fix of a non-critical finding | merged without a new review |
| "about seven issues" | `batchSize`, 7 by default. Each issue is a new agent call here, so a batch decides which issues that call is shown |
| when the session claims | right before each issue's work; an issue claimed by someone else meanwhile is set aside |
| who runs the gate | the coordinator, inside each lane's process, so one lane's gate never waits for another lane |
| a lane that is stuck, an agent that fails, a refused merge | the source names no end: the item waits on the human |
| no root ticket | no checkpoint and no label; the note and the report stay |
| a handoff step fails | the run still reports, and says what to complete by hand |

Assumed roles: the coordinator is the session; it also names the risk and writes the comments.

`processes/*/scripted/standins.json` holds three rows no agent plays, for `Gather` and `Hold`: samples the rule check needs. For `Hold` this means the check does not evaluate the waiting content (it reports any timed wait as a gap); the trials showed the wait working. `LOG.md` has the details.

## The review's findings

| finding | what changed |
| --- | --- |
| `Landing`, `Hold`: a wait with no bound | `looks` counts the looks of each pull request; at `maxLooks`, `lowerLate` leaves it to the human (`DraftWaiting`, cause `lowerLayer`) |
| `Judge`, `DraftWaiting`: a file from an earlier pull request or item could pass | every rule that needs a verdict asks `verdict.md` for this pull request and head; `waiting.md` has an `Item:` line, checked |
| the record lost the fixes of earlier passes | each fix returns its `record` and `gate`; `fixRecords` keeps them over all passes, `Landing` writes `record.md` from them, `Merge` and `MergeVersion` post it |
| (second round) the branch question declined after a merge: the merged work was neither released nor handed to anyone | `noBranch` also adds the version packages to the waiting list, with the release steps |

None is contested.

## Questions

None asked.

## Sequence

```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  actor Person
  participant Lane_agent as Lane agent
  participant Shared as Run's shared data
  FollowUp->>FollowUp_agent: Collect (issues, projectRoot, rootTicket)
  FollowUp_agent-->>FollowUp: Collect_rounds, repositories, setAside
  FollowUp->>FollowUp_agent: Prepare (repositories)
  FollowUp_agent-->>FollowUp: Prepare_rounds, prepared
  FollowUp->>FollowUp_agent: Brief (lane-brief.md, batchSize, prepared, projectRoot, repositories, skillFolder)
  FollowUp_agent-->>FollowUp: lane-brief.md, Brief_rounds, lanes
  loop each item of vars.lanes
    FollowUp->>+Lane: Lanes spawns Lane (id, repo, issues, laneBrief, lowerLanes, checkout, deferredBugs, releaseNotes, sessionBranch, projectRoot, skillFolder, maxPasses, maxLooks)
      Lane->>Person: Branch: asks branch
      Person-->>Lane: answers branch
      Lane->>Lane_agent: Claim (handled, item, projectRoot, repo, sessionBranch, setAside)
      Lane_agent-->>Lane: Claim_rounds, claimHolder, claimedIssue, handled, setAside
      Lane->>Lane_agent: VersionPr (checkout, filed, laneBrief, merged, projectRoot, releaseNotes, repo)
      Lane_agent-->>Lane: VersionPr_rounds, cause, ci, detail, filed, headSha, newIssues, newPackages, obstacle, pr, release
      Lane->>Shared: Settle writes settled/*.json
      Lane->>Lane_agent: Work (batchIssues, checkout, deferredBugs, filed, item, laneBranch, laneBrief, note, previousPr, projectRoot, repo)
      Lane_agent-->>Lane: Work_rounds, cause, ci, detail, filed, headSha, newIssues, obstacle, pr
      Lane->>Lane_agent: DraftWaiting (waiting.md, cause, detail, headSha, item, kind, newPackages, pr, projectRoot, releaseNotes, repo)
      Lane_agent-->>Lane: waiting.md, DraftWaiting_rounds, waitingFor, waitingStep
      Note over Lane: Gate
      Lane->>Lane_agent: NameRisk (headSha, item, kind, note, pr, projectRoot, repo)
      Lane_agent-->>Lane: NameRisk_rounds, fixRecords, pass, records, reproducedFor, request, reviewFrom, reviewedSha, risk, riskFor
      Lane->>Lane_agent: Review (headSha, pass, pr, projectRoot, records, repo, request, reviewFrom, risk, skillFolder)
      Lane_agent-->>Lane: Review_rounds, findings, reviewedSha
      Lane->>Lane_agent: Judge (verdict.md, filed, findings, fixRecords, headSha, maxPasses, pass, pr, projectRoot, records, repo, reproducedFor, reviewedSha, risk)
      Lane_agent-->>Lane: verdict.md, Judge_rounds, cause, ci, decision, detail, filed, fixRecords, humanStep, judged, newIssues, records, reproducedFor, reproduction, request, reviewedSha
      Lane->>Lane_agent: Fix (verdict.md, checkout, decision, filed, fixed, headSha, judged, laneBranch, laneBrief, pass, pr, projectRoot, repo, reviewedSha)
      Lane_agent-->>Lane: Fix_rounds, cause, ci, detail, filed, fixResult, fixed, headSha, newIssues, obstacle, pass, request, reviewFrom, reviewedSha
      Note over Lane: again: Judge —reverify→ Fix
      Note over Lane: again: Judge —reproduce→ Review
      Note over Lane: again: Fix —fixedToReverify→ Review
      Lane->>Lane_agent: PostWaiting (waiting.md, handled, item, kind, pr, projectRoot, repo, waiting, waitingStep)
      Lane_agent-->>Lane: PostWaiting_rounds, blocked, commentUrl, handled, postedFor, waiting
      Shared-->>Lane: Landing reads settled/*.json
      Shared-->>Lane: Hold reads settled/*.json
      Lane->>Lane_agent: Merge (record.md, verdict.md, checkout, handled, headSha, item, laneBrief, merged, pr, projectRoot, repo)
      Lane_agent-->>Lane: Merge_rounds, cause, detail, handled, issueState, mergeSha, merged, mergedPr, previousPr, recordUrl, refusal
      Lane->>Lane_agent: MergeVersion (record.md, verdict.md, headSha, pr, projectRoot, repo)
      Lane_agent-->>Lane: MergeVersion_rounds, cause, detail, mergeSha, mergedPr, recordUrl, refusal
      Lane->>Lane_agent: ConfirmPublish (filed, mergeSha, releaseNotes, repo)
      Lane_agent-->>Lane: ConfirmPublish_rounds, cause, detail, filed, newIssues, packages, release
      Note over Lane: again: Branch —branchNamed→ Next
      Note over Lane: again: Branch —noBranch→ Settle
      Note over Lane: again: Claim —taken→ Next
      Note over Lane: again: Claim —failed→ DraftWaiting
      Note over Lane: again: VersionPr —nothingToRelease→ Settle
      Note over Lane: again: VersionPr —stuck→ DraftWaiting
      Note over Lane: again: VersionPr —checkFailed→ DraftWaiting
      Note over Lane: again: VersionPr —failed→ DraftWaiting
      Note over Lane: again: Work —handedBack→ Gate
      Note over Lane: again: Work —stuck→ DraftWaiting
      Note over Lane: again: Work —checkFailed→ DraftWaiting
      Note over Lane: again: Work —failed→ DraftWaiting
      Note over Lane: again: DraftWaiting —failed→ Unposted
      Note over Lane: again: Gate —fixedToMerge→ Landing
      Note over Lane: again: Gate —needsHuman→ DraftWaiting
      Note over Lane: again: Gate —criticalOpen→ DraftWaiting
      Note over Lane: again: Gate —stuck→ DraftWaiting
      Note over Lane: again: Gate —checkFailed→ DraftWaiting
      Note over Lane: again: Gate —failed→ DraftWaiting
      Note over Lane: again: PostWaiting —issueLeft→ Next
      Note over Lane: again: PostWaiting —versionLeft→ Settle
      Note over Lane: again: PostWaiting —checkFailed→ Unposted
      Note over Lane: again: PostWaiting —failed→ Unposted
      Note over Lane: again: Unposted —issueLeft→ Next
      Note over Lane: again: Unposted —versionLeft→ Settle
      Note over Lane: again: Landing —brandNew→ DraftWaiting
      Note over Lane: again: Landing —lowerLate→ DraftWaiting
      Note over Lane: again: Hold —lookAgain→ Landing
      Note over Lane: again: Merge —merged→ Next
      Note over Lane: again: Merge —mergeRefused→ DraftWaiting
      Note over Lane: again: Merge —checkFailed→ DraftWaiting
      Note over Lane: again: Merge —failed→ DraftWaiting
      Note over Lane: again: MergeVersion —mergeRefused→ DraftWaiting
      Note over Lane: again: MergeVersion —checkFailed→ DraftWaiting
      Note over Lane: again: MergeVersion —failed→ DraftWaiting
      Note over Lane: again: ConfirmPublish —released→ Settle
      Note over Lane: again: ConfirmPublish —trustMissing→ DraftWaiting
      Note over Lane: again: ConfirmPublish —publishFailed→ DraftWaiting
      Note over Lane: again: ConfirmPublish —checkFailed→ DraftWaiting
      Note over Lane: again: ConfirmPublish —failed→ DraftWaiting
    Lane-->>-FollowUp: landed | waiting (Lanes joins)
  end
  Shared-->>FollowUp: Gather reads settled/*.json
  FollowUp->>FollowUp_agent: Checkpoint (progress.md, projectRoot, rootTicket)
  FollowUp_agent-->>FollowUp: Checkpoint_rounds, progressUrl
  FollowUp->>FollowUp_agent: Note (handoff.md, progress.md, results.json, projectRoot, rootTicket)
  FollowUp_agent-->>FollowUp: handoff.md, Note_rounds, notePath
  FollowUp->>FollowUp_agent: CommitNote (handoff.md, notePath, projectRoot, sessionBranch)
  FollowUp_agent-->>FollowUp: CommitNote_rounds, noteUrl
  FollowUp->>FollowUp_agent: UpdateTicket (progress.md, blocked, noteUrl, projectRoot, rootTicket)
  FollowUp_agent-->>FollowUp: UpdateTicket_rounds, marked, noteLine, ticketKind
  Note over FollowUp: again: Lanes —childFailed→ Gather
  Note over FollowUp: again: Checkpoint —checkpointed→ Note
  Note over FollowUp: again: Checkpoint —failed→ HandoffMissed
  Note over FollowUp: again: Note —checkFailed→ HandoffMissed
  Note over FollowUp: again: Note —failed→ HandoffMissed
  Note over FollowUp: again: HandoffMissed —missed→ Report
  Note over FollowUp: again: CommitNote —committed→ Closing
  Note over FollowUp: again: CommitNote —checkFailed→ HandoffMissed
  Note over FollowUp: again: CommitNote —failed→ HandoffMissed
  Note over FollowUp: again: Closing —ticketDone→ Report
  Note over FollowUp: again: UpdateTicket —updated→ Report
  Note over FollowUp: again: UpdateTicket —checkFailed→ HandoffMissed
  Note over FollowUp: again: UpdateTicket —failed→ HandoffMissed
```

## Shell (hybrid B)

Rounds: 2 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: FollowUp, Lane

## layers (check.sh --routes --cases --paths-needed)
routes: ok (FollowUp 41 pairs, 16 covering routes; Lane 82 pairs, 42 covering routes; 1 traces replayed; 19 ms)
  unproved  FollowUp: 31 pair(s) no path's trace takes (on the covering routes): Collect:nothingToDo, Collect:revise, Collect:failed, Prepare:revise, Prepare:failed, Report:waitingOnHuman, Report:nothingToDo, Brief:revise, Brief:failed, Collect:checkFailed, Lanes:childFailed, Prepare:checkFailed …
  unproved  Lane: 63 pair(s) no path's trace takes (on the covering routes): Next:branchBlocked, Next:nothingMerged, Branch:branchNamed, Branch:noBranch, Branch:reask, Claim:taken, Claim:revise, Claim:failed, VersionPr:nothingToRelease, VersionPr:revise, VersionPr:stuck, VersionPr:failed …
cases: ok (32 table leaves, 18774 cases, 84 from cases.json; 2122 ms)
  paths-needed: 59 crossings, 0 covered, 59 no path checks; keep 1 of 1 paths: smoke
  NEEDED      FollowUp: var repositories (Collect → Prepare, Brief, Lanes, Report): no path checks it where it is used
  NEEDED      FollowUp: var setAside (Collect → Progress, Report): no path checks it where it is used
  NEEDED      FollowUp: var prepared (Prepare → Brief, Lanes): no path checks it where it is used
  NEEDED      FollowUp: var lanes (Brief → Lanes, Gather): no path checks it where it is used
  NEEDED      FollowUp: var results (Gather → Progress, Report): no path checks it where it is used
  NEEDED      FollowUp: var blocked (Gather → Closing, UpdateTicket, Report): no path checks it where it is used
  NEEDED      FollowUp: var noteUrl (Progress, CommitNote → Closing, UpdateTicket, Report): no path checks it where it is used
  NEEDED      FollowUp: var missedStep (Progress, HandoffMissed → Report): no path checks it where it is used
  NEEDED      FollowUp: var notePath (Note → CommitNote): no path checks it where it is used
  NEEDED      FollowUp: file lane-brief.md (Brief → Lanes): no path checks it where it is used
  NEEDED      FollowUp: file results.json (Gather → Note): no path checks it where it is used
  NEEDED      FollowUp: file progress.md (Progress → Checkpoint, Note, UpdateTicket, Report): no path checks it where it is used
  NEEDED      FollowUp: file handoff.md (Note → CommitNote): no path checks it where it is used
  NEEDED      FollowUp: parameter id of Lane (Lanes → Lane/Settle): no path checks it where it is used
  NEEDED      FollowUp: parameter repo of Lane (Lanes → Lane/Next, Lane/Branch, Lane/Settle): no path checks it where it is used
  NEEDED      FollowUp: parameter issues of Lane (Lanes → Lane/Next, Lane/Branch): no path checks it where it is used
  NEEDED      FollowUp: parameter lowerLanes of Lane (Lanes → Lane/Landing, Lane/Hold): no path checks it where it is used
  NEEDED      FollowUp: parameter releaseNotes of Lane (Lanes → Lane/Branch): no path checks it where it is used
  NEEDED      FollowUp: parameter sessionBranch of Lane (Lanes → Lane/Open): no path checks it where it is used
  NEEDED      FollowUp: parameter maxPasses of Lane (Lanes → Lane/Judge): no path checks it where it is used
  NEEDED      FollowUp: parameter maxLooks of Lane (Lanes → Lane/Landing): no path checks it where it is used
  NEEDED      Lane: var laneBranch (Open, Branch → Branch, Work, Fix): no path checks it where it is used
  NEEDED      Lane: var handled (Open, Claim, Merge, PostWaiting, Unposted → Next, Branch, Claim, Merge, PostWaiting, Unposted): no path checks it where it is used
  NEEDED      Lane: var merged (Open, Merge → Next, Branch, VersionPr, Merge, Settle): no path checks it where it is used
  NEEDED      Lane: var waiting (Open, Branch, PostWaiting, Unposted → Branch, PostWaiting, Unposted, Settle): no path checks it where it is used
  NEEDED      Lane: var setAside (Open, Claim → Claim, Settle): no path checks it where it is used
  NEEDED      Lane: var filed (Open, Work, VersionPr, Judge, Fix, ConfirmPublish → Work, VersionPr, Judge, Fix, ConfirmPublish, Settle): no path checks it where it is used
  NEEDED      Lane: var fixed (Open, Fix → Fix, Settle): no path checks it where it is used
  NEEDED      Lane: var release (Open, VersionPr, ConfirmPublish → Settle): no path checks it where it is used
  NEEDED      Lane: var blocked (Open, Branch, PostWaiting, Unposted → Next): no path checks it where it is used
  NEEDED      Lane: var previousPr (Open, Merge → Work): no path checks it where it is used
  NEEDED      Lane: var kind (Next → NameRisk, Landing, DraftWaiting, PostWaiting, Unposted): no path checks it where it is used
  NEEDED      Lane: var item (Next → Claim, Work, NameRisk, Merge, DraftWaiting, PostWaiting, Unposted): no path checks it where it is used
  NEEDED      Lane: var note (Next → Work, NameRisk): no path checks it where it is used
  NEEDED      Lane: var batchIssues (Next → Work): no path checks it where it is used
  NEEDED      Lane: var pr (Next, Work, VersionPr → NameRisk, Review, Judge, Fix, Landing, Merge, MergeVersion, DraftWaiting, PostWaiting, Unposted): no path checks it where it is used
  NEEDED      Lane: var headSha (Next, Work, VersionPr, Fix → NameRisk, Review, Judge, Fix, Landing, Merge, MergeVersion, DraftWaiting): no path checks it where it is used
  NEEDED      Lane: var cause (Next, Work, VersionPr, Judge, Fix, Landing, Merge, MergeVersion, ConfirmPublish → DraftWaiting, Unposted): no path checks it where it is used
  NEEDED      Lane: var detail (Next, Work, VersionPr, Judge, Fix, Landing, Merge, MergeVersion, ConfirmPublish → DraftWaiting, Unposted): no path checks it where it is used
  NEEDED      Lane: var looks (Next, Landing → Landing): no path checks it where it is used
  NEEDED      Lane: var newPackages (VersionPr → Landing, DraftWaiting): no path checks it where it is used
  NEEDED      Lane: var pass (NameRisk, Fix → Review, Judge, Fix): no path checks it where it is used
  NEEDED      Lane: var fixRecords (NameRisk, Judge → Judge, Landing): no path checks it where it is used
  NEEDED      Lane: var reviewFrom (NameRisk, Fix → Review): no path checks it where it is used
  NEEDED      Lane: var records (NameRisk, Judge → Review, Judge): no path checks it where it is used
  NEEDED      Lane: var request (NameRisk, Judge, Fix → Review): no path checks it where it is used
  NEEDED      Lane: var reviewedSha (NameRisk, Review, Judge, Fix → Judge, Fix): no path checks it where it is used
  NEEDED      Lane: var reproducedFor (NameRisk, Judge → Judge): no path checks it where it is used
  NEEDED      Lane: var risk (NameRisk → Review, Judge): no path checks it where it is used
  NEEDED      Lane: var findings (Review → Judge): no path checks it where it is used
  NEEDED      Lane: var decision (Judge → Fix): no path checks it where it is used
  NEEDED      Lane: var judged (Judge → Fix): no path checks it where it is used
  NEEDED      Lane: var mergeSha (Merge, MergeVersion → ConfirmPublish): no path checks it where it is used
  NEEDED      Lane: var waitingFor (DraftWaiting → Unposted): no path checks it where it is used
  NEEDED      Lane: var waitingStep (DraftWaiting → PostWaiting, Unposted): no path checks it where it is used
  NEEDED      Lane: file verdict.md (Judge → Fix, Merge, MergeVersion): no path checks it where it is used
  NEEDED      Lane: file lower-lanes.md (Landing, Hold → Landing, Hold): no path checks it where it is used
  NEEDED      Lane: file record.md (Landing → Merge, MergeVersion): no path checks it where it is used
  NEEDED      Lane: file waiting.md (DraftWaiting → PostWaiting): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
FLOW FollowUp/Gather reads file results.json unwritten on 27 route(s), e.g. Collect:collected Prepare:prepared Brief:briefed Lanes:settled Gather:gathered Progress:toTicket Checkpoint:failed HandoffMissed:missed Report:landed
FLOW Lane/Landing reads file lower-lanes.md unwritten on 58 route(s), e.g. Open:opened Next:releaseTurn VersionPr:handedBack Gate/NameRisk:riskNamed Gate/Review:reviewed Gate/Judge:merge Landing:issueLands Merge:merged Next:nothingMerged Settle:landed
flow: 2 finding(s) (232 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: FollowUp, 12 steps to landed, 0 answers (fixtures/smoke-params.json)
  FollowUp: no form answers found that keep to the route (the forms on it are left unanswered)
  Lane: no form answers found that keep to the route (the forms on it are left unanswered)
  Lane: no form answers found that keep to the route (the forms on it are left unanswered)
  FollowUp/Lanes spawns Lane per item of vars.lanes: answered for 2 items
  Lane: no form answers found that keep to the route (the forms on it are left unanswered)
  Lane: no form answers found that keep to the route (the forms on it are left unanswered)
  FollowUp/Lanes spawns Lane per item of vars.lanes: answered for 2 items
FAIL       smoke (route Progress:noTicket: not found after Gather;route Closing:ticketTurn: not found after Note;route UpdateTicket:revise: not found after Note)
```

### Review

Verdict: revise.

- C3 processes/Lane/process.fsm.json: an open pull request can be lost when Work ends in `failed` or `checkFailed` (the agent dies after opening it, or keeps claiming handedBack with red CI). `Next` has reset `pr` to "", and neither route sets it, so DraftWaiting → PostWaiting (or Unposted) records `pr: ""` and `blocked: false`. The lane then runs Claim → Work for the next issue on the same `laneBranch`, without asking for another branch. The source says a pull request left open blocks the branch, to ask the human for another name before the rest of the lane, and never to restart the branch over it. Only Work.md's prose guards this, and no route or check does. Fix: have DraftWaiting look up and return the pull request still open from `laneBranch` (an output such as `openPr`, empty when none). Set `pr` from it in the `drafted` rule, so PostWaiting's `blocked` leads to `Branch`. In Unposted, where no lookup is confirmed, treat an issue stopped after Work with an empty `pr` as blocked. Add hand cases for Work `failed` and `checkFailed` with an open pull request and issues left, and update the MAPPING.md row.

### Contested

none

Verified: no (the review is revise)
