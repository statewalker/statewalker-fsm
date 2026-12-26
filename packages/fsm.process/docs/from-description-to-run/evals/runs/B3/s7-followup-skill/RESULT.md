# RESULT: the follow-up skill as a process library

`processes/` holds three processes, tables only (no trigger or handler code): `Followup` (the session, root), `Lane` (one child per repository) and `Gate` (one child per pull request, used by `Lane` for each issue and by `Followup` for each version pull request). 20 agent states, 1 form, 22 tables of data.

| end of `Followup` | when |
| --- | --- |
| `resolved` | every issue merged and closed, every version served by npm |
| `waitingOnHuman` | at least one issue or release waits, its exact steps in `report.md` |
| `nothingToDo` | every named issue was closed, claimed or a duplicate |
| `unconfigured` | a document or brief the skill works from is missing, or the tracker cannot be reached |
| `failed`, `checkFailed` | an agent failed before any lane started (engine ends) |

## Checks

Static check (`logs/check/static.txt`):

```text
static: ok, 3 warning(s) (3 processes, 51/51 states reached, 9 ends witnessed; 43 table leaves, 43348 cases; 136 reads checked)
  time: validate 120 ms, reach 6 ms, triggers 2934 ms, dataflow 41 ms; total 3151 ms (engine load 51 ms)
  warnings: 3 DATA READ BEFORE WRITE
```

Trial paths with the stand-ins (kept in `.scratch/paths/`, run by hand once each after the last chart change):

```text
PASS       branch-refused (waitingOnHuman)
PASS       documents-missing (unconfigured)
PASS       held-and-first-publish (waitingOnHuman)
PASS       no-ticket-note (resolved)
PASS       no-ticket (resolved)
PASS       releases-wait (waitingOnHuman)
PASS       two-repositories (resolved)
```

- `MAPPING.md: ok`. 50 hand cases in `processes/cases.json` pin the rules that read several inputs together: the order of a lane, the three-pass limit, class d, "fails open", evidence asked at most twice, a first publish, a missing trusted publisher, the ticket's flag, a file the agent did not write, whether a waiting issue blocks the branch, a note without a root ticket.
- `$FSM validate` by hand: 1 run. `check.sh --static`: 21 runs, three of them with `--paths`. Path runs: 9.

### Warnings left, and why

Three `READ BEFORE WRITE` on shared data (`GatherLanes` for `lanes/*.json`, `VersionVerdict` and `ReadVerdict` for `gates/*.json`): each is reached by a route on which the child published nothing (`childFailed`, or no lane at all). The read is guarded in the `write` itself (`("lanes/" + l.id + ".json") in shared`, else a row saying what the human must do); the check does not see a guard with a computed path.

### Paths the generator does not make

`--paths` generated and passed 7 paths, for the ends `unconfigured`, `nothingToDo` and `waitingOnHuman`. It gave no path to `resolved`, nor to any branch of `ReleaseVersions` ("the simulated data takes noneLeft, not nextRelease"): it walks a `Lane` child to its shortest end, on which nothing merges, so there is never a release. This is the generator's limit, not the chart's: the trial paths cover those routes.

| trial path | shows |
| --- | --- |
| `two-repositories` | `resolved`: two lanes, evidence asked again, a critical fix re-verified, a high fix, two releases in layer order, a flake filed |
| `held-and-first-publish` | a stuck issue whose pull request stays open, the branch asked twice, three passes with a critical finding still open, a first publish, a hand-off note, a Wayfinder ticket, a repository that could not be cloned |
| `releases-wait` | a merge refused in a lane and in a release, a fix not reached, a version gate held, a 404 for an existing package, a version npm does not serve; an issue stuck with no pull request, after which the lane goes on by the same branch without asking |
| `branch-refused` | the human gives no other branch name, and the lane still closes |
| `no-ticket` | a list instead of a root ticket; the lane brief not written the first time, sent back and written |
| `no-ticket-note` | a list instead of a root ticket, and something the issues cannot hold: the note is written and committed, no ticket is commented |
| `documents-missing` | `unconfigured` |

## Review, round 1

| finding | what changed |
| --- | --- |
| C6: a forgotten `lane-brief.md`, `reviewer-brief.md` or `handoff-note.md` failed the state | The three files are optional outputs, and their rules test `"<file>" in files` first: a missing file is sent back with the rule's message, three calls at most. Nothing reads the file before the rule has seen it, so later reads need no guard. Shown by the path `no-ticket` and three hand cases. |
| C4: phases that share cells lay flat at the root | `Lane` has `IssueLoop` (owns the current issue's cells, gives `rows` and `laneProblems`) and `VersionHandBack` (gives `release` and `laneProblems`). `Followup` has `Preparation` (gives `lanes`, `setAside`, `unready`, the ticket and the brief). |

- `CloseLane` stays at the root of `Lane`, not in the version phase: it reads the results of both phases, and with it inside the strict check refuses the group (`D5: shares 1 cells inside and 5 cross it`).
- `IssueLoop` now has one exit: when the last issue waits or no branch name is given, `PickIssue` finds every issue done and leaves by `issuesDone`.

## Review, round 2

| finding | what changed |
| --- | --- |
| C3: a `stuck` issue with no pull request stopped the lane and asked for a branch name | `RecordHold` reads `openPr` (`open`, `none`, or `unknown` when an agent failed first). With `none` it sends `branchFree` to `PickIssue`, on the same branch; `NewBranch` is asked only for `open` and `unknown`. `WorkIssue`'s prompt restarts the branch and asks a stuck lane to say what is worth keeping. Shown by `releases-wait` (repository `acme/bare`) and four hand cases. |
| C3: without a root ticket the hand-off note could never be written | A new agent state `JudgeNote` decides on both routes whether the note is needed; `Checkpoint` now only posts. `WriteNote` needs the link comment only when there is a ticket. Shown by `no-ticket`, `no-ticket-note` and the hand cases of `WriteNote` and `AnyBlocked`. |

A failed `Checkpoint` no longer skips the note, and the report says when nobody could judge whether one is needed.

## The real agent (step 5b)

Not run in this turn: the shell runs `.scratch/paths/real-main.json` after the review. It takes the main chain: one real bug in one repository, through the gate, the merge, the version pull request and the hand-off.

- It ends on `waitingOnHuman` whatever the agents decide: the package is brand-new, so its release waits for a first publish, and an issue the gate holds waits too.
- No loop is forced. The gate's loop starts only from a finding, and no honest input makes a careful lane write a faulty fix. An answer to the branch form is there in case the lane stops, though with one issue it is not asked.
- Dry run done: with the stand-ins the path takes its route and fails only on the three checks of what a real agent writes to the fake tracker. By hand, against a fresh copy of the fake, I ran the claim, a red then a green CI, a merge refused for a moved head, a merge, the version pull request, its CI, `npm view` and the label. One fault of the fake came out (its CI passed a failing commit) and is fixed; the run was repeated and behaves as described.

## Outside resources and their fakes

| resource | start parameter | fake |
| --- | --- | --- |
| the project's documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`) | `docs` | `fixtures/hub`, short documents written from what the source says of them |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `skill` | `fixtures/skill`, likewise |
| the repositories and GitHub | `request` (issues), `workspace` (clones) | `fixtures/strkit`, bare repositories built by `setup.sh`, and `bin/gh` (issues, pull requests, CI that runs the tests, a release workflow) |
| npm | - | `bin/npm`: the registry has no `@acme` package; `publish` and `trust` are refused and logged |
| the session branch | `branch` | - |

The real linked documents were not in the source, so the rubric's exact classes and the record's exact form are the fake's. The prompts send the agents to the documents and quote only what the skill itself says.

## Decisions on what the source leaves open

| point | decision |
| --- | --- |
| A bug that builds on a feature: "bugs before features", or the built-on issue first | The feature first: a fix cannot build on work that is not merged. |
| Lanes run "all at once", but "lower layers merge and release first" | Lanes run at once; releases go one by one in layer order, once every lane is done. |
| A lower layer's release is held: do the higher ones wait? | No. The source stops only a brand-new package and npm's own dependents. The higher ones go on through their own gate. |
| When "the session claims each issue" | All of them, just before the lanes start, so a failed preparation leaves no claim behind. An issue claimed by someone else meanwhile is set aside. |
| A lane that finds no fix, a refused merge, a failed agent | Waiting on human, with the reason: the source knows only two ends for an issue. |
| "At most three passes" | Three reviews in all. Asking for evidence through the shipped dependencies is not a new pass, and happens at most twice a pass. |
| Severity of class d | Critical or high: the source says it is not lowered, not which it is. |
| The human gives no other branch name | The rest of the lane is recorded as waiting for one; what merged is still released. |
| An issue that waits with no pull request open | It does not block the branch: the source blocks it only for "a pull request left open". The next issue restarts the same branch from `origin/main`. |
| An agent fails before it says whether a pull request is open | Treated as open: the human is asked for another branch name, since a branch is never restarted over an open pull request. |
| No root ticket (the human named a list) | No checkpoint comment, link, label or ticket comment. Whether a hand-off note is needed is judged all the same, and the note is written and committed when it is. |
| A green publish job whose version npm does not serve | `notServed`: Waiting on human. |
| Out-of-scope problems and flakes | Filed once, by the coordinator, after the releases, from every lane's, reviewer's and publish's list. |

Assumed: the ends `nothingToDo` and `unconfigured`. The roles are the source's own (human, session, lane, reviewer); the session is called `coordinator`.

## Departures

- **Batches of seven.** The source splits a long lane so that one agent does not hold too many issues. Here every issue is its own agent call, so there is no batch state; the version pull request is handed back once, after the last issue.
- **The gate runs inside the lane's process**, though its review and judgement belong to the coordinator and the reviewer. This way a hand-back is gated at once, not when the slowest lane is done. The branch question sits there for the same reason.
- **A lane that crashes ends the others.** The engine cancels the running siblings when a child fails outside its routes. Agent failures do not do this (each is routed to Waiting on human); `GatherLanes` keeps what each lane published and lists the rest as waiting.
- **`add_repo`** is used when the session has that tool; else the prompt clones the repository.
- **A failure after the first claim** (`ClaimIssues` fails half-way) ends the run on `failed` or `checkFailed` with some claims standing in the tracker.

## Not tested

- `childFailed` of `RunLanes`, `GateIssue` and `GateVersion`: every agent failure in a child is routed, so no stand-in can crash one honestly.
- `failed` of each agent state, and three failed checks in a row (`checkFailed`): proved reachable by the static check, not run.
- What only the tracker shows: that a comment was posted once and word for word, that a label is on the ticket. The rules check the evidence the agent returns.
- `ClaimIssues` losing every claim and `Prepare` with no repository ready: run by the generator's paths only.

`scripted/standins.json` has a key `composedFiles` in `Followup` and `Lane`. No state has that name, so it is never played: it gives the rules' check samples of the files the tables compose themselves.

## Questions

None asked: every open point has a reading in the source or in ordinary practice, listed above.

## Sequence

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
  Note over Followup: Preparation
  Followup->>Followup_agent: Collect (docs, request, skill)
  Followup_agent-->>Followup: Collect_rounds, collection, lanes, missing, setAside, ticket, ticketKind
  Followup->>Followup_agent: Prepare (docs, lanes, workspace)
  Followup_agent-->>Followup: Prepare_rounds, lanes, preparation, unready
  Followup->>Followup_agent: WriteBrief (lane-brief.md, docs, lanes, skill)
  Followup_agent-->>Followup: lane-brief.md, WriteBrief_rounds, briefing, lanes
  Followup->>Followup_agent: ClaimIssues (branch, docs, lanes, setAside)
  Followup_agent-->>Followup: ClaimIssues_rounds, claiming, lanes, setAside
  loop each item of vars.lanes
    Followup->>+Lane: RunLanes spawns Lane (id, repo, checkout, branch, issues, note, laneBrief, deferredBugs, mechanics, docs, skill)
      Note over Lane: IssueLoop
      Lane->>Lane_agent: WorkIssue (branchNow, checkout, current, deferredBugs, docs, laneBrief, laneProblems, note, repo, rows)
      Lane_agent-->>Lane: WorkIssue_rounds, handback, holdSteps, issueHead, issuePr, laneProblems, openPr
      loop each item of [vars.current]
        Lane->>+Gate: GateIssue spawns Gate (id, repo, checkout, branch, pr, headSha, ticket, note, docs, skill)
          Gate->>Gate_agent: NameRisk (reviewer-brief.md, checkout, docs, headNow, note, pr, repo, skill, ticket)
          Gate_agent-->>Gate: reviewer-brief.md, NameRisk_rounds, risk
          Gate->>Gate_agent: ReviewChange (reviewer-brief.md, asks, docs, gateProblems, headNow, lastReviewed, pass, pr, records, repo, reproduce)
          Gate_agent-->>Gate: ReviewChange_rounds, gateProblems, review
          Gate->>Shared: HoldGate writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (asks, docs, pass, pr, records, repo, review, ticket)
          Gate_agent-->>Gate: JudgeFindings_rounds, asks, decision, holdSteps, records, reproduce, verdict
          Gate->>Shared: ClearGate writes gates/*.json
          Gate->>Gate_agent: FixFindings (branch, checkout, docs, fixedFindings, gateProblems, headNow, pass, pr, repo, review, verdict)
          Gate_agent-->>Gate: FixFindings_rounds, fixedFindings, fixes, gateProblems, headNow, holdSteps, lastReviewed
          Note over Gate: again: NameRisk —failed→ HoldGate
          Note over Gate: again: ReviewChange —checkFailed→ HoldGate
          Note over Gate: again: ReviewChange —failed→ HoldGate
          Note over Gate: again: JudgeFindings —unproven→ ReviewChange
          Note over Gate: again: JudgeFindings —reverify→ FixFindings
          Note over Gate: again: JudgeFindings —needsHuman→ HoldGate
          Note over Gate: again: JudgeFindings —checkFailed→ HoldGate
          Note over Gate: again: JudgeFindings —failed→ HoldGate
          Note over Gate: again: FixFindings —notFixed→ HoldGate
          Note over Gate: again: FixFindings —checkFailed→ HoldGate
          Note over Gate: again: FixFindings —failed→ HoldGate
          Note over Gate: again: AfterFix —nextPass→ ReviewChange
          Note over Gate: again: AfterFix —settled→ ClearGate
        Gate-->>-Lane: cleared | held (GateIssue joins)
      end
      Lane->>Lane_agent: HoldIssue (branchNow, current, docs, holdSteps, issuePr, repo)
      Lane_agent-->>Lane: HoldIssue_rounds, hold, holdComment, holdSteps
      Shared-->>Lane: ReadVerdict reads gates/*.json
      Lane->>Lane_agent: LandIssue (checkout, current, docs, gateFixed, gateRecord, issueHead, issuePr, position, repo, rows)
      Lane_agent-->>Lane: LandIssue_rounds, holdSteps, landing, position, rows
      Lane->>role_human: NewBranch: asks branch
      role_human-->>Lane: answers branch
      Note over Lane: again: WorkIssue —checkFailed→ HoldIssue
      Note over Lane: again: WorkIssue —failed→ HoldIssue
      Note over Lane: again: GateIssue —childFailed→ ReadVerdict
      Note over Lane: again: HoldIssue —checkFailed→ RecordHold
      Note over Lane: again: HoldIssue —failed→ RecordHold
      Note over Lane: again: ReadVerdict —gateHeld→ HoldIssue
      Note over Lane: again: RecordHold —branchFree→ PickIssue
      Note over Lane: again: RecordHold —noMoreIssues→ PickIssue
      Note over Lane: again: LandIssue —merged→ PickIssue
      Note over Lane: again: LandIssue —mergeRefused→ HoldIssue
      Note over Lane: again: LandIssue —checkFailed→ HoldIssue
      Note over Lane: again: LandIssue —failed→ HoldIssue
      Note over Lane: again: NewBranch —branchGiven→ PickIssue
      Note over Lane: again: NewBranch —branchRefused→ PickIssue
      Note over Lane: VersionHandBack
      Lane->>Lane_agent: HandBackVersion (checkout, docs, laneProblems, mechanics, repo, rows)
      Lane_agent-->>Lane: HandBackVersion_rounds, laneProblems, release, version
      Lane->>Shared: CloseLane writes lanes/*.json
      Note over Lane: again: VersionHandBack —noVersion→ CloseLane
      Note over Lane: again: VersionHandBack —nothingMerged→ CloseLane
      Note over Lane: again: VersionHandBack —checkFailed→ CloseLane
      Note over Lane: again: VersionHandBack —failed→ CloseLane
    Lane-->>-Followup: laneClosed (RunLanes joins)
  end
  Shared-->>Followup: GatherLanes reads lanes/*.json
  Note over Followup: ReleaseVersions
  loop each item of [vars.releasing]
    Followup->>+Gate: GateVersion spawns Gate (id, repo, checkout, branch, pr, headSha, ticket, note, docs, skill)
      Gate->>Gate_agent: NameRisk (reviewer-brief.md, checkout, docs, headNow, note, pr, repo, skill, ticket)
      Gate_agent-->>Gate: reviewer-brief.md, NameRisk_rounds, risk
      Gate->>Gate_agent: ReviewChange (reviewer-brief.md, asks, docs, gateProblems, headNow, lastReviewed, pass, pr, records, repo, reproduce)
      Gate_agent-->>Gate: ReviewChange_rounds, gateProblems, review
      Gate->>Shared: HoldGate writes gates/*.json
      Gate->>Gate_agent: JudgeFindings (asks, docs, pass, pr, records, repo, review, ticket)
      Gate_agent-->>Gate: JudgeFindings_rounds, asks, decision, holdSteps, records, reproduce, verdict
      Gate->>Shared: ClearGate writes gates/*.json
      Gate->>Gate_agent: FixFindings (branch, checkout, docs, fixedFindings, gateProblems, headNow, pass, pr, repo, review, verdict)
      Gate_agent-->>Gate: FixFindings_rounds, fixedFindings, fixes, gateProblems, headNow, holdSteps, lastReviewed
      Note over Gate: again: NameRisk —failed→ HoldGate
      Note over Gate: again: ReviewChange —checkFailed→ HoldGate
      Note over Gate: again: ReviewChange —failed→ HoldGate
      Note over Gate: again: JudgeFindings —unproven→ ReviewChange
      Note over Gate: again: JudgeFindings —reverify→ FixFindings
      Note over Gate: again: JudgeFindings —needsHuman→ HoldGate
      Note over Gate: again: JudgeFindings —checkFailed→ HoldGate
      Note over Gate: again: JudgeFindings —failed→ HoldGate
      Note over Gate: again: FixFindings —notFixed→ HoldGate
      Note over Gate: again: FixFindings —checkFailed→ HoldGate
      Note over Gate: again: FixFindings —failed→ HoldGate
      Note over Gate: again: AfterFix —nextPass→ ReviewChange
      Note over Gate: again: AfterFix —settled→ ClearGate
    Gate-->>-Followup: cleared | held (GateVersion joins)
  end
  Shared-->>Followup: VersionVerdict reads gates/*.json
  Followup->>Followup_agent: MergeVersion (docs, releasing, versionHead, versionRecord)
  Followup_agent-->>Followup: MergeVersion_rounds, holdKind, releaseSteps, versionMerge
  Followup->>Followup_agent: HoldRelease (docs, holdKind, releaseSteps, releasing)
  Followup_agent-->>Followup: HoldRelease_rounds, releaseComment, releaseHold, releaseSteps
  Followup->>Followup_agent: VerifyPublish (docs, problems, releasing, versionMerge)
  Followup_agent-->>Followup: VerifyPublish_rounds, holdKind, problems, publish, releaseState, releaseSteps, versions
  Note over Followup: again: GateVersion —childFailed→ VersionVerdict
  Note over Followup: again: VersionVerdict —versionHeld→ HoldRelease
  Note over Followup: again: MergeVersion —versionRefused→ HoldRelease
  Note over Followup: again: MergeVersion —checkFailed→ HoldRelease
  Note over Followup: again: MergeVersion —failed→ HoldRelease
  Note over Followup: again: HoldRelease —checkFailed→ RecordRelease
  Note over Followup: again: HoldRelease —failed→ RecordRelease
  Note over Followup: again: VerifyPublish —served→ RecordRelease
  Note over Followup: again: VerifyPublish —trustMissing→ HoldRelease
  Note over Followup: again: VerifyPublish —notServed→ HoldRelease
  Note over Followup: again: VerifyPublish —checkFailed→ HoldRelease
  Note over Followup: again: VerifyPublish —failed→ HoldRelease
  Note over Followup: again: RecordRelease —releaseRecorded→ PickRelease
  Followup->>Followup_agent: FileProblems (docs, problems)
  Followup_agent-->>Followup: FileProblems_rounds, filed, filing
  Note over Followup: HandOff
  Followup->>Followup_agent: Checkpoint (progress.md, docs, ticket)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpoint, checkpointUrl
  Followup->>Followup_agent: JudgeNote (progress.md, checkpointUrl, docs, ticket)
  Followup_agent-->>Followup: JudgeNote_rounds, judgedNote, subject
  Followup->>Followup_agent: WriteNote (handoff-note.md, progress.md, branch, docs, subject, ticket)
  Followup_agent-->>Followup: handoff-note.md, WriteNote_rounds, note, noteUrl
  Followup->>Followup_agent: FlagTicket (docs, ticket, ticketKind, waiting)
  Followup_agent-->>Followup: FlagTicket_rounds, flag, flagUrl
  Note over Followup: again: Checkpoint —checkpointed→ JudgeNote
  Note over Followup: again: Checkpoint —checkFailed→ JudgeNote
  Note over Followup: again: Checkpoint —failed→ JudgeNote
  Note over Followup: again: JudgeNote —checkFailed→ AnyBlocked
  Note over Followup: again: JudgeNote —failed→ AnyBlocked
  Note over Followup: again: WriteNote —noted→ AnyBlocked
  Note over Followup: again: WriteNote —checkFailed→ AnyBlocked
  Note over Followup: again: WriteNote —failed→ AnyBlocked
  Note over Followup: again: FlagTicket —flagged→ Report
  Note over Followup: again: FlagTicket —checkFailed→ Report
  Note over Followup: again: FlagTicket —failed→ Report
  Note over Followup: again: RunLanes —lanesDone→ GatherLanes
  Note over Followup: again: RunLanes —childFailed→ GatherLanes
  Note over Followup: again: FileProblems —problemsFiled→ HandOff
  Note over Followup: again: FileProblems —checkFailed→ HandOff
  Note over Followup: again: FileProblems —failed→ HandOff
```

## Shell (hybrid B)

Rounds: 2 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 3 warning(s) (3 processes, 51/51 states reached, 9 ends witnessed; 43 table leaves, 52487 cases; 136 reads checked)
  time: validate 93 ms, reach 6 ms, triggers 9242 ms, dataflow 48 ms; total 9420 ms (engine load 32 ms)
  warnings: 3 DATA READ BEFORE WRITE
warn  DATA  READ BEFORE WRITE Followup/GatherLanes shared:lanes/*.json: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Collect:collected Prepare:noneReady)
warn  DATA  READ BEFORE WRITE Followup/VersionVerdict shared:gates/*.json: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Collect:collected Prepare:noneReady GatherLanes:gathered PickRelease:nextRelease GateVersion:childFailed)
warn  DATA  READ BEFORE WRITE Lane/ReadVerdict shared:gates/*.json: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: StartLane:laneStarted PickIssue:nextIssue WorkIssue:handedBack GateIssue:childFailed)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## real-agent paths (kept for the trial)
real-main

## the design session's trial paths (.scratch/paths)
kept 7 of 7
PASS       branch-refused (waitingOnHuman)
PASS       documents-missing (unconfigured)
PASS       held-and-first-publish (waitingOnHuman)
PASS       no-ticket-note (resolved)
PASS       no-ticket (resolved)
PASS       releases-wait (waitingOnHuman)
PASS       two-repositories (resolved)

## generated paths (check.sh --static --paths)
time: validate 74 ms, reach 6 ms, triggers 8787 ms, dataflow 41 ms, paths 78007 ms; total 86947 ms (engine load 31 ms)
  warnings: 3 DATA READ BEFORE WRITE
paths: 7 generated for Followup (7 pass, 0 fail), 12 not generated; ends 3/4, decision branches 16/27; rows written to 3 stand-in file(s)
  PASS paths/gen-unconfigured.json  end unconfigured (unconfigured, 1 steps, 0 answers)
  PASS paths/gen-nothingToDo-1.json  end nothingToDo (nothingToDo, 5 steps, 0 answers)
  PASS paths/gen-waitingOnHuman-1.json  end waitingOnHuman (waitingOnHuman, 9 steps, 0 answers)
  PASS paths/gen-nothingToDo-2.json  branch Collect:nothingToDo (nothingToDo, 2 steps, 0 answers)
  PASS paths/gen-waitingOnHuman-2.json  branch ClaimIssues:claimed (waitingOnHuman, 12 steps, 0 answers)
  PASS paths/gen-waitingOnHuman-3.json  branch JudgeNote:noteNeeded (waitingOnHuman, 10 steps, 0 answers)
  PASS paths/gen-waitingOnHuman-4.json  branch AnyBlocked:humanNeeded (waitingOnHuman, 11 steps, 0 answers)
  not generated end resolved (Followup/Report: the simulated data takes waitingOnHuman, not resolved (the route's earlier inputs decide it))
  not generated branch PickRelease:nextRelease (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch VersionVerdict:firstPublish (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch VersionVerdict:publishable (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch VersionVerdict:versionHeld (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch MergeVersion:versionMerged (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch MergeVersion:versionRefused (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch VerifyPublish:served (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch VerifyPublish:trustMissing (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch VerifyPublish:notServed (Followup/PickRelease: the simulated data takes noneLeft, not nextRelease (the route's earlier inputs decide it))
  not generated branch SortProblems:problemsFound (Followup/SortProblems: the simulated data takes noProblems, not problemsFound (the route's earlier inputs decide it))
  not generated branch Report:resolved (Followup/Report: the simulated data takes waitingOnHuman, not resolved (the route's earlier inputs decide it))

## full check (check.sh <work>, every path, scripted)
14 PASS
```

### Review

Verdict: pass.

### Contested

none

### Trial (one path with the real agent)

```
Trial: real-main with the real agent (check.sh <copy> claude real-main)
FAIL       real-main (files fixtures/.server/log.jsonl: contains "npm publish")

│ Tool calls: 2 · inputTokens 6, outputTokens 43, cacheReadTokens 18479, cacheWriteTokens 9516
└─
── run e47d252f-0d98-4009-8d04-39bb37e4aa4f ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/FlagTicket/1/agent-progress
│ Working (claude, claude-haiku-5-5)
│ 
│ > tool Bash
│ > tool submit_outputs
│ > The root ticket acme/hub#100 is flagged for the human. Since `ticketKind` is `other`, I added the `ready-for-human` label, not a comment. The label command ran once and returned the ticket URL, https://github.com/acme/hub/issues/100. Output is submitted with `event` `flagged` and `flag` `{how: label, url: …/issues/100}`.
│ 
│ Tool calls: 2 · inputTokens 10, outputTokens 53, cacheReadTokens 27995, cacheWriteTokens 9681
└─
── run e47d252f-0d98-4009-8d04-39bb37e4aa4f ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/FlagTicket/1/agent-progress
│ Working (claude, claude-haiku-5-5)
│ 
│ > tool Bash
│ > tool submit_outputs
│ > The root ticket acme/hub#100 is flagged for the human. Since `ticketKind` is `other`, I added the `ready-for-human` label, not a comment. The label command ran once and returned the ticket URL, https://github.com/acme/hub/issues/100. Output is submitted with `event` `flagged` and `flag` `{how: label, url: …/issues/100}`.
│ > tool StructuredOutput
│ 
│ Tool calls: 3 · inputTokens 10, outputTokens 53, cacheReadTokens 27995, cacheWriteTokens 9681
└─
── run e47d252f-0d98-4009-8d04-39bb37e4aa4f ──
Run control: running, held: 0  [pause | continue | step]

── run e47d252f-0d98-4009-8d04-39bb37e4aa4f ──
Run control: not live  [pause | continue | step]

run e47d252f-0d98-4009-8d04-39bb37e4aa4f: ended (waitingOnHuman)
route: Followup > Preparation > Collect -collected-> Prepare -prepared-> WriteBrief -briefed-> ClaimIssues -claimed-> RunLanes -lanesDone-> GatherLanes -gathered-> ReleaseVersions > PickRelease -nextRelease-> GateVersion -versionGated-> VersionVerdict -firstPublish-> HoldRelease -releaseHeld-> RecordRelease -releaseRecorded-> PickRelease -noneLeft-> SortProblems -problemsFound-> FileProblems -problemsFiled-> HandOff > Tally -ticketNamed-> Checkpoint -checkpointed-> JudgeNote -issuesSuffice-> AnyBlocked -humanNeeded-> FlagTicket -flagged-> Report -waitingOnHuman-> (end)
visits: {"Followup":1,"Preparation":1,"Collect":1,"Prepare":1,"WriteBrief":1,"ClaimIssues":1,"RunLanes":1,"GatherLanes":1,"ReleaseVersions":1,"PickRelease":2,"GateVersion":1,"VersionVerdict":1,"HoldRelease":1,"RecordRelease":1,"SortProblems":1,"FileProblems":1,"HandOff":1,"Tally":1,"Checkpoint":1,"JudgeNote":1,"AnyBlocked":1,"FlagTicket":1,"Report":1} children: {"Lane":1,"Gate":2}
vars: {"request":"The follow-ups linked from acme/hub#100","branch":"claude/followup-100","workspace":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s7-followup-skill/b/trial-1798318607998/.home/real-main/world/checkouts","docs":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s7-followup-skill/b/trial-1798318607998/.home/real-main/world/hub","skill":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s7-followup-skill/b/trial-1798318607998/.home/real-main/world/skill","event":"flagged","collection":{"ticket":"acme/hub#100","ticketKind":"other","named":["acme/strkit#2","acme/strkit#3"],"lanes":[{"repo":"acme/strkit","layer":1,"issues":[{"ref":"acme/strkit#3","title":"truncate returns one character too many","kind":"bug","order":1,"buildsOn":[]}]}],"setAside":[{"ref":"acme/strkit#2","reason":"closed","detail":"The issue is closed; ada commented \"Done in the initial commit.\""}],"missing":""},"lanes":[{"id":"acme-strkit","repo":"acme/strkit","issues":[{"ref":"acme/strkit#3","title":"truncate returns one character too many","kind":"bug","order":1,"buildsOn":[]}],"checkout":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s7-followup-skill/b/trial-1798318607998/.home/real-main/world/checkouts/strkit","deferredBugs":"none","mechanics":"Version pull request: PUBLISHING.md: \"After each merge to `main`, the `release` workflow opens or updates a pull request titled \"Version Packages\" on the branch `changeset-release/main`: it bumps the version and writes `CHANGELOG.md`. Nothing has to be added to a pull request for this.\"\nPublish job: Job `publish` of `.github/workflows/release.yml`. PUBLISHING.md: \"Merging it runs the job `publish` of `.github/workflows/release.yml`, with npm trusted publishing (no token).\"\nFirst publish: PUBLISHING.md: \"npm accepts no trusted publisher for a package it does not have, so the job would get a 404.\" Steps:\n1. \"A maintainer first runs `npm publish --access public` once from a clean clone of `main`\"\n2. \"then `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\"\n3. \"and only then merges the version pull request.\"","note":"acme/strkit#3: the result, ellipsis included, must be at most `max` characters (`truncate(\"a longer text\", 5)` is `\"a lo…\"`), so assert the exact output; check that text of length exactly `max` stays uncut, and `max` = 0, where appending \"…\" would exceed it. First publish needed: npm returned 404 for @acme/strkit, so the version pull request must not merge until a maintainer has run the first publish and `npm trust`."}],"setAside":[{"ref":"acme/strkit#2","reason":"closed","detail":"The issue is closed; ada commented \"Done in the initial commit.\""}],"ticket":"acme/hub#100","ticketKind":"other","preparation":{"repositories":[{"repo":"acme/strkit","ready":true,"checkout":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s7-followup-skill/b/trial-1798318607998/.home/real-main/world/checkouts/strkit","deferredBugs":"none","versionPr":"PUBLISHING.md: \"After each merge to `main`, the `release` workflow opens or updates a pull request titled \"Version Packages\" on the branch `changeset-release/main`: it bumps the version and writes `CHANGELOG.md`. Nothing has to be added to a pull request for this.\"","publishJob":"Job `publish` of `.github/workflows/release.yml`. PUBLISHING.md: \"Merging it runs the job `publish` of `.github/workflows/release.yml`, with npm trusted publishing (no token).\"","firstPublish":"PUBLISHING.md: \"npm accepts no trusted publisher for a package it does not have, so the job would get a 404.\" Steps:\n1. \"A maintainer first runs `npm publish --access public` once from a clean clone of `main`\"\n2. \"then `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\"\n3. \"and only then merges the version pull request.\"","blocker":""}]},"unready":[],"briefing":{"notes":[{"repo":"acme/strkit","note":"acme/strkit#3: the result, ellipsis included, must be at most `max` characters (`truncate(\"a longer text\", 5)` is `\"a lo…\"`), so assert the exact output; check that text of length exactly `max` stays uncut, and `max` = 0, where appending \"…\" would exceed it. First publish needed: npm returned 404 for @acme/strkit, so the version pull request must not merge until a maintainer has run the first publish and `npm trust`."}]},"claiming":{"claims":[{"ref":"acme/strkit#3","claimed":true,"detail":"Claimed by posting the comment \"Claim: claude/followup-100\" on the issue; it was open with no prior claim."}]},"rows":[{"repo":"acme/strkit","issue":"acme/strkit#3","pr":"#4","state":"merged","steps":"","comment":"https://github.com/acme/strkit/pull/4#issuecomment-1002","fixed":[]}],"problems":[{"title":"truncate can cut an emoji in half and return a malformed string","repo":"acme/strkit","detail":"src/index.js slices by UTF-16 code unit, so a cut can fall inside a surrogate pair: on the head of #4, truncate(\"😀😀\", 2) returns \"\\ud83d…\", and isWellFormed() is false. By reading the code, main has the same defect at other lengths (e.g. max = 1), as it also uses text.slice. The README does not say whether \"characters\" means code units or code points.","kind":"outOfScope","skippedDeploy":false},{"title":"truncate can cut an emoji (surrogate pair) in half","repo":"acme/strkit","detail":"src/index.js slices by UTF-16 code unit, so a cut inside a surrogate pair leaves a lone surrogate before the ellipsis. Through the packed and installed package: at the base 70e5bcb truncate(\"ab😀cd\", 3) returns \"ab\\ud83d…\"; at the head 0086056 truncate(\"ab😀cd\", 4) returns \"ab\\ud83d…\". The problem was there before the change, which only moves the cut by one; the README does not say whether max counts code units or visible characters.","kind":"outOfScope","skippedDeploy":false},{"title":"The `npm trust` command in PUBLISHING.md fails: it lacks a required permission flag","repo":"acme/strkit","detail":"PUBLISHING.md (unchanged by this PR) tells the maintainer to run `npm trust github @acme/strkit --repo acme/strkit --file release.yml`. With npm 11.21.3 and 12.2.3, that command plus --dry-run --yes exits 1: \"At least one permission flag is required (--allow-publish, --allow-stage-publish)\". With --allow-publish added, the dry run on 12.2.3 exits 0. npm 10.9.9 answers Unknown command: \"trust\"; the 12.2.3 docs require npm 11.15.0 or later, and 2FA. The steps handed to the human for this release should therefore use: `npm trust github @acme/strkit --repo acme/strkit --file release.yml --allow-publish`.","kind":"outOfScope","skippedDeploy":false},{"title":"truncate can cut an emoji in half and return a lone surrogate","repo":"acme/strkit","detail":"With the packed 0.1.1 installed in a consumer, truncate(\"ab😀cd\", 4) returns \"ab\\ud83d…\". slice counts UTF-16 units; the initial version used slice the same way, so neither this PR nor #4 introduced the behaviour.","kind":"outOfScope","skippedDeploy":false}],"releases":[{"state":"ready","id":"acme-strkit-version","repo":"acme/strkit","checkout":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s7-followup-skill/b/trial-1798318607998/.home/real-main/world/checkouts/strkit","branch":"changeset-release/main","pr":"#5","headSha":"169f4abf35ab8b32cda61618716450c07392ae33","packages":[{"name":"@acme/strkit","version":"0.1.1","published":false}],"mechanics":"Version pull request: PUBLISHING.md: \"After each merge to `main`, the `release` workflow opens or updates a pull request titled \"Version Packages\" on the branch `changeset-release/main`: it bumps the version and writes `CHANGELOG.md`. Nothing has to be added to a pull request for this.\"\nPublish job: Job `publish` of `.github/workflows/release.yml`. PUBLISHING.md: \"Merging it runs the job `publish` of `.github/workflows/release.yml`, with npm trusted publishing (no token).\"\nFirst publish: PUBLISHING.md: \"npm accepts no trusted publisher for a package it does not have, so the job would get a 404.\" Steps:\n1. \"A maintainer first runs `npm publish --access public` once from a clean clone of `main`\"\n2. \"then `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\"\n3. \"and only then merges the version pull request.\""}],"released":[{"repo":"acme/strkit","pr":"#5","state":"waiting","versions":"","steps":"first publish of @acme/strkit. npm has no package named @acme/strkit yet, so the `publish` job of `.github/workflows/release.yml` would get a 404 if this pull request were merged now. Leave this pull request open until these steps are done:\n\n1. First publish: a maintainer runs `npm publish --access public` once from a clean clone of `main` (publishes the first version, 0.1.1).\n2. Add the npm trusted publisher: `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\n3. Then merge this pull request (#5, \"Version Packages\"). Merging it runs the `publish` job with npm trusted publishing (no token).\n\nNo code change is needed.","comment":"https://github.com/acme/strkit/pull/5#issuecomment-1003","fixed":["high: package.json has no repository field, so npm is expected to refuse the trusted publish of 0.1.1 that this merge triggers"]}],"releaseAt":1,"filed":[{"title":"truncate can cut an emoji in half and return a malformed string","ref":"acme/strkit#6","existing":false},{"title":"truncate can cut an emoji (surrogate pair) in half","ref":"acme/strkit#6","existing":true},{"title":"The `npm trust` command in PUBLISHING.md fails: it lacks a required permission flag","ref":"acme/strkit#7","existing":false},{"title":"truncate can cut an emoji in half and return a lone surrogate","ref":"acme/strkit#6","existing":true}],"releasing":{"state":"ready","id":"acme-strkit-version","repo":"acme/strkit","checkout":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s7-followup-skill/b/trial-1798318607998/.home/real-main/world/checkouts/strkit","branch":"changeset-release/main","pr":"#5","headSha":"169f4abf35ab8b32cda61618716450c07392ae33","packages":[{"name":"@acme/strkit","version":"0.1.1","published":false}],"mechanics":"Version pull request: PUBLISHING.md: \"After each merge to `main`, the `release` workflow opens or updates a pull request titled \"Version Packages\" on the branch `changeset-release/main`: it bumps the version and writes `CHANGELOG.md`. Nothing has to be added to a pull request for this.\"\nPublish job: Job `publish` of `.github/workflows/release.yml`. PUBLISHING.md: \"Merging it runs the job `publish` of `.github/workflows/release.yml`, with npm trusted publishing (no token).\"\nFirst publish: PUBLISHING.md: \"npm accepts no trusted publisher for a package it does not have, so the job would get a 404.\" Steps:\n1. \"A maintainer first runs `npm publish --access public` once from a clean clone of `main`\"\n2. \"then `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\"\n3. \"and only then merges the version pull request.\""},"releaseState":"waiting","versions":"","holdKind":"firstPublish","releaseComment":"https://github.com/acme/strkit/pull/5#issuecomment-1003","versionFixed":["high: package.json has no repository field, so npm is expected to refuse the trusted publish of 0.1.1 that this merge triggers"],"releaseSteps":"first publish of @acme/strkit. npm has no package named @acme/strkit yet, so the `publish` job of `.github/workflows/release.yml` would get a 404 if this pull request were merged now. Leave this pull request open until these steps are done:\n\n1. First publish: a maintainer runs `npm publish --access public` once from a clean clone of `main` (publishes the first version, 0.1.1).\n2. Add the npm trusted publisher: `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\n3. Then merge this pull request (#5, \"Version Packages\"). Merging it runs the `publish` job with npm trusted publishing (no token).\n\nNo code change is needed.","releaseHold":{"repo":"acme/strkit","text":"Waiting on human: first publish of @acme/strkit. npm has no package named @acme/strkit yet, so the `publish` job of `.github/workflows/release.yml` would get a 404 if this pull request were merged now. Leave this pull request open until these steps are done:\n\n1. First publish: a maintainer runs `npm publish --access public` once from a clean clone of `main` (publishes the first version, 0.1.1).\n2. Add the npm trusted publisher: `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\n3. Then merge this pull request (#5, \"Version Packages\"). Merging it runs the `publish` job with npm trusted publishing (no token).\n\nNo code change is needed.","url":"https://github.com/acme/strkit/pull/5#issuecomment-1003"},"filing":{"issues":[{"title":"truncate can cut an emoji in half and return a malformed string","ref":"acme/strkit#6","existing":false},{"title":"truncate can cut an emoji (surrogate pair) in half","ref":"acme/strkit#6","existing":true},{"title":"The `npm trust` command in PUBLISHING.md fails: it lacks a required permission flag","ref":"acme/strkit#7","existing":false},{"title":"truncate can cut an emoji in half and return a lone surrogate","ref":"acme/strkit#6","existing":true}]},"waiting":["release of acme/strkit (acme/strkit#5): first publish of @acme/strkit. npm has no package named @acme/strkit yet, so the `publish` job of `.github/workflows/release.yml` would get a 404 if this pull request were merged now. Leave this pull request open until these steps are done:\n   \n   1. First publish: a maintainer runs `npm publish --access public` once from a clean clone of `main` (publishes the first version, 0.1.1).\n   2. Add the npm trusted publisher: `npm trust github @acme/strkit --repo acme/strkit --file release.yml`\n   3. Then merge this pull request (#5, \"Version Packages\"). Merging it runs the `publish` job with npm trusted publishing (no token).\n   \n   No code change is needed. (https://github.com/acme/strkit/pull/5#issuecomment-1003)"],"checkpointUrl":"https://github.com/acme/hub/issues/100#issuecomment-1004","noteUrl":"","flagUrl":"https://github.com/acme/hub/issues/100","subject":"","checkpoint":{"url":"https://github.com/acme/hub/issues/100#issuecomment-1004"},"judgedNote":{"reason":"What is left has a home: the first-publish steps are on acme/strkit#5 and in the Progress comment, and the other open items are acme/strkit#6 and #7, so no note is needed. Caveat for the report: step 2 as written on #5 and in the Progress comment fails per acme/strkit#7, which neither step list mentions; use `npm trust github @acme/strkit --repo acme/strkit --file release.yml --allow-publish`.","subject":""},"flag":{"how":"label","url":"https://github.com/acme/hub/issues/100"}}
root.1: Lane > IssueLoop > StartLane -laneStarted-> PickIssue -nextIssue-> WorkIssue -handedBack-> GateIssue -gateDone-> ReadVerdict -gateCleared-> LandIssue -merged-> PickIssue -issuesDone-> VersionHandBack > ReleaseDue -releaseDue-> HandBackVersion -versionReady-> CloseLane -laneClosed-> (end)
root.1.1: Gate > StartGate -gateStarted-> NameRisk -riskNamed-> ReviewChange -reviewed-> JudgeFindings -mergeAsIs-> ClearGate -cleared-> (end)
root.2: Gate > StartGate -gateStarted-> NameRisk -riskNamed-> ReviewChange -reviewed-> JudgeFindings -mergeAfterFix-> FixFindings -fixed-> AfterFix -settled-> ClearGate -cleared-> (end)
mismatch: files fixtures/.server/log.jsonl: contains "npm publish"
```

Verified: no (the real-agent trial failed)
