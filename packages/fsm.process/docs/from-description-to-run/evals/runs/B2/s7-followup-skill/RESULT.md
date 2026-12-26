# RESULT

The skill "Follow-up" as four processes: `Followup` (root), `Lane` (one per repository), `Release` (one per version pull request), `Gate` (one per pull request, used by both). Every leaf is an events table; 20 are agent states, one (`Lane/AskBranch`) is a form. The root ends on `completed`, `waitingOnHuman` or `nothingToDo`.

## Checks

- `check.sh --static`: `static: ok`, 51 of 51 states reached, every end witnessed, 36 warnings, explained below. `validate --strict` is clean; `check.sh --mapping`: `MAPPING.md: ok`.
- Nine trial paths in `.scratch/paths/`, run in a copy with the stand-ins, all PASS: `plain`, `listed`, `batches` (end `completed`), `gate-verdicts`, `branch-refused`, `release-failures`, `open-pull-request` (`waitingOnHuman`), `all-aside`, `all-taken` (`nothingToDo`).
- These runs used `CHECK_LAYERS=0`: without it, `check.sh` stops before any path on the `GAP` and `SET FAILS` cases the static check only warns about.
- `processes/cases.json` holds the cases for the rules that read lists of objects together.
- The fakes of GitHub and npm were driven by hand through the chain (75 checks, all as expected): claim, clone, failing test, fix, pull request, checks, merge at the expected head, version pull request, publish job, `npm view`, and each failure case below. Every fake repository passes its own tests on `main`.
- No real agent has run any prompt, and nothing here has touched GitHub or npm.

### Warnings left

| warning | why it stays |
| --- | --- |
| `GAP`, `SET FAILS`, `DECLINE` (29) | the generator puts `"x"` where the schema has a list of objects or a file of JSON, or leaves out a value every route has set (`filed`, `current`); the run never holds such data. The hand cases or the trial paths take each of these rules with data of the right shape. `AskBranch`'s decline has a rule; it fails only on such data |
| `READ BEFORE WRITE` `Gather` `lanes/*.json`, `Summarise` `releases/*.json` | the reads take only files that exist (`in shared`); the analysis does not see the guard on a computed path |
| `READ BEFORE WRITE` `CommitNote` `handoff.md`, `notePath` | optional because a run may need no note; `CommitNote` is entered only on `noteWritten`, whose rule tests both |
| `READ BEFORE WRITE` `Fix` `lane-brief.md` | `Next` can send `nextIssue` only once a batch is set, which leads through `Brief` |
| `READ BEFORE WRITE` `VersionPr` `publishing` | `mergedLeft` needs a merged issue, so `Prepare` has succeeded |
| `READ BEFORE WRITE` `WaitPublish` `mergeCommit` | optional because a merge may be refused; `merged` tests it |

### Path generator

`check.sh --static --paths`, tried in a copy, generated one path and could not generate the other 18:

- the one generated (`gen-checkFailed`) fails because of the generator: it writes a `scripted/index.ts` in its run copy that exports a stand-in for `_system`, the shared prompt, and the build refuses it (P3). The library's own `index.ts` is right;
- the ends `completed`, `waitingOnHuman`, `nothingToDo` and their branches are not generated: the walker does not build the lanes' results out of shared data ("the simulated data takes noneToRelease, not layerHeldBack"; "no child end makes its join take lanesEnded").

The trial paths reach all three ends and the one loop through a person (`gate-verdicts`: a used branch name, then a new one). Nothing in the library was changed to suit the generator.

## Decisions on what the source leaves open

| point | decision |
| --- | --- |
| "bugs before features" against "an issue that another one builds on before that other one" | a feature a bug builds on comes before that bug; otherwise bugs first |
| lanes start "all at once", yet "lower layers merge and release first" | issue pull requests merge as the gate clears them (step 4 says so); releases go layer by layer. A higher layer's *merges* do not wait for a lower layer |
| a lower layer's release did not happen | higher layers' version pull requests stay open, waiting on a human. The source names no one who decides otherwise |
| the gate runs inside each lane, not after all lanes hand back | "for each handback": no lane waits for another. The coordinator still judges |
| the human gives no new branch name | the lane's remaining issues wait on them; what already merged is still released |
| "at most three passes" | three reviews in all, the first included (`passLimit`) |
| "more than about seven issues" | `batchSize`, 7. Each issue also gets its own agent call, so a batch bounds the brief, not a context |
| an issue nobody can fix, a refused merge, a step whose agent fails | it waits on a human, so every issue ends merged or waiting, as the source asks |
| a brand-new package | the version pull request is gated first, then left open: nothing of it is released until the human's first publish, known packages included |
| a claim lost to another session between collecting and claiming | the issue is set aside with that reason |
| the human gives a list, no root ticket | no ticket comment or label; the report carries everything |
| where release comments go | on the version pull request (assumed) |
| nobody could look whether a pull request is open on the lane's branch (`Hold` failed) | the branch counts as blocked: the human is asked for another name |
| a pull request that took several gate passes | the record posted holds every pass's rows and gate line, in order |
| the hand-off partly fails after the work is done | the run still ends on its result, and the report names the part it could not confirm |

Assumed roles: `repository host` (refuses a merge, runs the publish job) and `npm registry`, named for the facts they answer.

## Departures: what the tables do not check

- The order by issue number within a kind is the `Collect` prompt's only.
- That a later layer waits is done by the parent releasing layer after layer: a rule cannot wait on a shared file named by a computed path.
- The facts of outside systems (green CI, a posted comment, a closed issue, a served version) are the agent's report, checked for form and completeness.
- Prompts only: the force-push rule, the shared container's rules, the flake rules, no foreground poller.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the hub: `docs/process/` (`README.md`, `merging.md`, `prevention.md`, `handoffs.md`), `docs/agents/issue-tracker.md`, `docs/projects.md` | `hub` | `fixtures/hub`, short documents written from what the source says of them; their details (the rubric's table, a claim's form) are invented |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `skillFolder` | `fixtures/skill`, likewise |
| the repositories, their trackers, pull requests and CI | `request`, `workspace`, `sessionBranch`, `rootPullRequest` | `fixtures/setup.sh` builds bare origins (each with `PUBLISHING.md`, `ci.yml` and real tests) and a git checkout of the hub; `fixtures/bin/gh` serves issues, claims, pull requests, runs and merges over them. Its checks run each repository's own tests. It refuses a command naming no repository, and `main` takes merged pull requests only |
| npm | none | `fixtures/bin/npm`: `view` from the fake registry; `publish` and `trust` are refused (not logged in); every other command goes to the real npm |
| the cloud session's `add_repo` | none | none: without the tool, `Prepare` clones |

The fake's code, seed and log (`log.jsonl`, one line per call) are under `fixtures/.server/`; no prompt names them. The root tickets it holds:

| `request` | what it shows |
| --- | --- |
| `acme/hub#100` | three issues in two layers that can all be fixed, merged and released |
| `acme/hub#200` | a closed issue, a duplicate, a claim made meanwhile, a published name to change, a brand-new package, a flaky check (`acme/ui`) |
| `acme/hub#300` | only a claimed and a closed issue |
| `acme/hub#400` | a Wayfinder ticket: a 404 for a known package (`cli`), a failing publish job (`site`), a green job npm does not show (`docs`), nothing to publish (`notes`), a refused merge (`locked`) |
| `acme/hub#500` | an issue claimed between collecting and claiming |
| `acme/hub#600` | a check that never passes, so a pull request stays open (`acme/jobs`) |

What the fake cannot force: the reviewer's and the coordinator's judgement (a critical finding on every pass, as the stand-ins play for `acme/auth`), and a refused `--force-with-lease`.

`fixtures/smoke-params.json` starts the ordinary run (`acme/hub#100`, two repositories in two layers, three issues), which ends on `completed`.

## Next step

Step 5b, the real agent, was not run. It would take the path `plain`, as `real-plain`, against the fakes above; `open-pull-request`, as `real-open-pull-request`, is the one that takes a lane through `Hold` and `AskBranch`.

## Review, first round

| finding | what changed |
| --- | --- |
| no fake for the repositories, trackers, CI and npm | `fixtures/setup.sh`, `fixtures/bin/gh`, `fixtures/bin/npm` and their code; `workspace` now points into the run's copy |
| a fix that fails with its pull request open did not block the branch | `Hold` returns `openPr`, checked; `RecordHeld` blocks on it; path `open-pull-request` |
| the record posted was only the last pass's | the gate shares every pass's record; checked in `gate-verdicts` |
| `Prepare` could not use `add_repo` | the tool is in its list; the clone is the fallback |

None contested.

## Questions

None asked. The one most worth the owner's confirmation is the second row of the decisions: should a higher layer's issue pull requests wait to merge until the lower layer is released?

## Counts

Two turns. Validate by hand: 3 (one of them on the generator's copy). Static checks: 9 on the library, 1 with `--paths` in a copy. Trial runs in a copy: 7. The first stopped at the layers; the third failed `gate-verdicts` on a text the report no longer repeats, and the path was corrected; the fifth stopped on a chart error, since fixed.

## Sequence

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Lane as Lane
  participant Lane_agent as Lane agent
  actor role_human as human
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect
  Followup_agent-->>Followup: Collect_rounds, aside, docsRead, issues, lanes, rootKind, rootTicket, setAside, work
  Followup->>Followup_agent: Claim (aside, lanes)
  Followup_agent-->>Followup: Claim_rounds, aside, claims, taken, work
  Shared-->>Followup: Gather reads lanes/*.json
  loop each item of vars.work
    Followup->>+Lane: Lanes spawns Lane (id, repo, layer, issues, hub, skillFolder, workspace, branch, batchSize, passLimit)
      Lane->>Lane_agent: Prepare (issues, workspace)
      Lane_agent-->>Lane: Prepare_rounds, batch, blocked, branchNow, checkout, deferredBugs, filed, fixed, publishing, registered, release, results, todo, usedBranches
      Lane->>role_human: AskBranch: asks branch
      role_human-->>Lane: answers branch
      Lane->>Lane_agent: Fix (lane-brief.md, branchNow, checkout, current, deferredBugs, filed, filedByLane)
      Lane_agent-->>Lane: Fix_rounds, ci, failingTest, filed, filedByLane, head, holdWhy, issue, pr, why
      Lane->>Lane_agent: Brief (lane-brief.md, batch, checkout, deferredBugs, publishing, skillFolder)
      Lane_agent-->>Lane: lane-brief.md, Brief_rounds
      Lane->>Lane_agent: VersionPr (checkout, filed, filedAtRelease, publishing, results)
      Lane_agent-->>Lane: VersionPr_rounds, filed, filedAtRelease, packages, release, versionCi, versionHead, versionPr
      Lane->>Shared: Share writes lanes/*.json
      loop each item of [vars.current]
        Lane->>+Gate: Gate spawns Gate (id, repo, hub, skillFolder, passLimit, checkout, branch, pr, head, ticket, risk)
          Gate->>Gate_agent: Review (review.md, checkout, headNow, pass, records, reviewedHead, risk, skillFolder)
          Gate_agent-->>Gate: review.md, Review_rounds, reproduction, reviewedCommit, risksTried
          Gate->>Gate_agent: Judge (review.md, headNow, pass, passLimit, records, risk)
          Gate_agent-->>Gate: Judge_rounds, decision, findings, judgedCommit, outOfScope, record, steps
          Gate->>Shared: Share writes gates/*.json
          Gate->>Gate_agent: FileIssues (filed, outOfScope)
          Gate_agent-->>Gate: FileIssues_rounds, filed, filedNow, outOfScope
          Gate->>Gate_agent: ApplyFixes (branch, checkout, decision, filed, filedByLane, findings, fixed, headNow, pass, record, records)
          Gate_agent-->>Gate: ApplyFixes_rounds, filed, filedByLane, fixCi, fixed, fixedHead, fixedRows, headNow, pass, records, reviewedHead
          Note over Gate: again: Review —failed→ Stopped
          Note over Gate: again: Judge —checkFailed→ Stopped
          Note over Gate: again: Judge —failed→ Stopped
          Note over Gate: again: Decide —noFixNeeded→ Share
          Note over Gate: again: Decide —outOfPasses→ Share
          Note over Gate: again: Decide —humanNeeded→ Share
          Note over Gate: again: FileIssues —filed→ Decide
          Note over Gate: again: FileIssues —failed→ Unfiled
          Note over Gate: again: ApplyFixes —fixedForMerge→ Share
          Note over Gate: again: ApplyFixes —fixedForReview→ Review
          Note over Gate: again: ApplyFixes —checkFailed→ Stopped
          Note over Gate: again: ApplyFixes —failed→ Stopped
          Note over Gate: again: Unfiled —noted→ Decide
        Gate-->>-Lane: cleared | waiting (Gate joins)
      end
      Lane->>Lane_agent: Hold (branchNow, current, holdWhy, pr)
      Lane_agent-->>Lane: Hold_rounds, heldIssue, holdComment, holdSteps, holdUrl, openPr
      Shared-->>Lane: ReadVerdict reads gates/*.json
      Lane->>Lane_agent: Land (checkout, current, fixed, fixedHere, head, pr, record, results)
      Lane_agent-->>Lane: Land_rounds, fixed, holdWhy, issueClosed, landed, mergeCommit, recordUrl, refusal, results
      Note over Lane: again: Prepare —failed→ StopLane
      Note over Lane: again: StopLane —mergedLeft→ VersionPr
      Note over Lane: again: StopLane —laneStopped→ Share
      Note over Lane: again: AskBranch —branchNamed→ Next
      Note over Lane: again: AskBranch —branchRefused→ Next
      Note over Lane: again: Fix —checkFailed→ Hold
      Note over Lane: again: Fix —failed→ Hold
      Note over Lane: again: Brief —briefed→ Next
      Note over Lane: again: Brief —checkFailed→ StopLane
      Note over Lane: again: Brief —failed→ StopLane
      Note over Lane: again: VersionPr —versionReady→ Share
      Note over Lane: again: VersionPr —noRelease→ Share
      Note over Lane: again: VersionPr —failed→ BlockRelease
      Note over Lane: again: Gate —childFailed→ Hold
      Note over Lane: again: Hold —checkFailed→ RecordHeld
      Note over Lane: again: Hold —failed→ RecordHeld
      Note over Lane: again: BlockRelease —releaseBlocked→ Share
      Note over Lane: again: ReadVerdict —waiting→ Hold
      Note over Lane: again: RecordHeld —recorded→ Next
      Note over Lane: again: Land —merged→ Next
      Note over Lane: again: Land —notMerged→ Hold
      Note over Lane: again: Land —checkFailed→ Hold
      Note over Lane: again: Land —failed→ Hold
    Lane-->>-Followup: laneEnded (Lanes joins)
  end
  Shared-->>Followup: Summarise reads releases/*.json
  loop each item of vars.releasing
    Followup->>+Release: Releases spawns Release (id, repo, layer, checkout, pr, head, packages, hub, skillFolder, passLimit)
      loop each item of [params.id]
        Release->>+Gate: Gate spawns Gate (id, repo, hub, skillFolder, passLimit, checkout, branch, pr, head, ticket, risk)
          Gate->>Gate_agent: Review (review.md, checkout, headNow, pass, records, reviewedHead, risk, skillFolder)
          Gate_agent-->>Gate: review.md, Review_rounds, reproduction, reviewedCommit, risksTried
          Gate->>Gate_agent: Judge (review.md, headNow, pass, passLimit, records, risk)
          Gate_agent-->>Gate: Judge_rounds, decision, findings, judgedCommit, outOfScope, record, steps
          Gate->>Shared: Share writes gates/*.json
          Gate->>Gate_agent: FileIssues (filed, outOfScope)
          Gate_agent-->>Gate: FileIssues_rounds, filed, filedNow, outOfScope
          Gate->>Gate_agent: ApplyFixes (branch, checkout, decision, filed, filedByLane, findings, fixed, headNow, pass, record, records)
          Gate_agent-->>Gate: ApplyFixes_rounds, filed, filedByLane, fixCi, fixed, fixedHead, fixedRows, headNow, pass, records, reviewedHead
          Note over Gate: again: Review —failed→ Stopped
          Note over Gate: again: Judge —checkFailed→ Stopped
          Note over Gate: again: Judge —failed→ Stopped
          Note over Gate: again: Decide —noFixNeeded→ Share
          Note over Gate: again: Decide —outOfPasses→ Share
          Note over Gate: again: Decide —humanNeeded→ Share
          Note over Gate: again: FileIssues —filed→ Decide
          Note over Gate: again: FileIssues —failed→ Unfiled
          Note over Gate: again: ApplyFixes —fixedForMerge→ Share
          Note over Gate: again: ApplyFixes —fixedForReview→ Review
          Note over Gate: again: ApplyFixes —checkFailed→ Stopped
          Note over Gate: again: ApplyFixes —failed→ Stopped
          Note over Gate: again: Unfiled —noted→ Decide
        Gate-->>-Release: cleared | waiting (Gate joins)
      end
      Shared-->>Release: ReadVerdict reads gates/*-version.json
      Release->>Release_agent: AskHuman (cause, checkout, missing, why)
      Release_agent-->>Release: AskHuman_rounds, askComment, askSteps, askUrl
      Release->>Release_agent: Merge (headNow, record)
      Release_agent-->>Release: Merge_rounds, cause, mergeCommit, recordUrl, refusal, why
      Release->>Shared: Share writes releases/*.json
      Release->>Release_agent: WaitPublish (filed, filedAtRelease, mergeCommit)
      Release_agent-->>Release: WaitPublish_rounds, cause, failure, filed, filedAtRelease, jobUrl, missing, why
      Release->>Release_agent: Confirm
      Release_agent-->>Release: Confirm_rounds, absent, cause, served, why
      Note over Release: again: Stopped —stopNoted→ AskHuman
      Note over Release: again: NewPackages —firstPublish→ AskHuman
      Note over Release: again: AskHuman —checkFailed→ Share
      Note over Release: again: AskHuman —failed→ Share
      Note over Release: again: Merge —notMerged→ AskHuman
      Note over Release: again: Merge —checkFailed→ Stopped
      Note over Release: again: Merge —failed→ Stopped
      Note over Release: again: WaitPublish —trustMissing→ AskHuman
      Note over Release: again: WaitPublish —jobFailed→ AskHuman
      Note over Release: again: WaitPublish —checkFailed→ Stopped
      Note over Release: again: WaitPublish —failed→ Stopped
      Note over Release: again: Confirm —versionsServed→ Share
      Note over Release: again: Confirm —notServed→ AskHuman
      Note over Release: again: Confirm —checkFailed→ Stopped
      Note over Release: again: Confirm —failed→ Stopped
    Release-->>-Followup: published | waiting (Releases joins)
  end
  Followup->>Followup_agent: Checkpoint (progress.md, rootTicket)
  Followup_agent-->>Followup: Checkpoint_rounds, progressUrl
  Followup->>Followup_agent: WriteNote (handoff.md, lanes.json, progress.md, releases.json, waiting)
  Followup_agent-->>Followup: handoff.md, WriteNote_rounds, noNoteWhy, notePath
  Followup->>Followup_agent: CommitNote (handoff.md, notePath, rootPullRequest, rootTicket, sessionBranch)
  Followup_agent-->>Followup: CommitNote_rounds, noteUrl
  Followup->>Followup_agent: UpdateTicket (noteUrl, rootKind, rootTicket, waiting)
  Followup_agent-->>Followup: UpdateTicket_rounds, linkUrl, marked, triage
  Note over Followup: again: Claim —allTaken→ Gather
  Note over Followup: again: Lanes —lanesEnded→ Gather
  Note over Followup: again: NextLayer —noneToRelease→ Summarise
  Note over Followup: again: Releases —layerEnded→ NextLayer
  Note over Followup: again: Checkpoint —checkpointed→ WriteNote
  Note over Followup: again: Checkpoint —checkFailed→ WriteNote
  Note over Followup: again: Checkpoint —failed→ WriteNote
  Note over Followup: again: WriteNote —checkFailed→ TicketLeft
  Note over Followup: again: WriteNote —failed→ TicketLeft
  Note over Followup: again: CommitNote —committed→ TicketLeft
  Note over Followup: again: CommitNote —checkFailed→ TicketLeft
  Note over Followup: again: CommitNote —failed→ TicketLeft
  Note over Followup: again: UpdateTicket —ticketUpdated→ Report
  Note over Followup: again: UpdateTicket —checkFailed→ Report
  Note over Followup: again: UpdateTicket —failed→ Report
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 36 warning(s) (4 processes, 51/51 states reached, 11 ends witnessed; 47 table leaves, 35941 cases; 147 reads checked)
  time: validate 107 ms, reach 8 ms, triggers 5480 ms, dataflow 50 ms; total 5678 ms (engine load 33 ms)
  warnings: 20 RULE SET FAILS, 8 RULE GAP, 1 RULE DECLINE, 7 DATA READ BEFORE WRITE
warn  RULE  SET FAILS     Followup/NextLayer: layerDue: its when holds but its set or reason fails in 54 cases, e.g. toRelease=["x"]; unreleased=[]; released=[]: No such key: layer

>    1 | vars.toRelease.filter(l, l.layer == vars.toRelease[0].layer)
                              
warn  RULE  GAP           Followup/Releases: 90 of 163 cases match no rule with every form answered and no re-ask, e.g. unreleased=[]; children done:waiting
warn  RULE  SET FAILS     Followup/Releases: layerEnded: its when holds but its set or reason fails in 90 cases, e.g. unreleased=[]; children done:waiting: No such key: layer

>    1 | vars.unreleased + children.filter(c, c.end != "published").map(c, c.parameters.layer)
     
warn  RULE  GAP           Followup/Summarise: 138 of 172 cases match no rule with every form answered and no re-ask, e.g. laneResults=["x"]; heldLanes=[]; releases.json
warn  RULE  SET FAILS     Followup/Summarise: summarised: its when holds but its set or reason fails in 138 cases, e.g. laneResults=["x"]; heldLanes=[]; releases.json: No such key: results

>    1 | lines(join(vars.laneResults.map(l, join(l.results.filter(x, x.status == "waiting").map(x,
warn  RULE  SET FAILS     Gate/Decide: outOfPasses: its when holds but its set or reason fails in 261 cases, e.g. outOfScope=[]; decision="reverify"; pass=3; findings=["x"]; passLimit=3; pr="https://github.com/acme/core/pull/1": No such key: severity

>    1 | "Critical findings are still open after " + string(params.passLimit) + " gate passes: " 
warn  RULE  GAP           Gate/Unfiled: 42 of 73 cases match no rule with every form answered and no re-ask, e.g. filed=[]; outOfScope=["x"]; repo="acme/core"
warn  RULE  SET FAILS     Gate/Unfiled: noted: its when holds but its set or reason fails in 42 cases, e.g. filed=[]; outOfScope=["x"]; repo="acme/core": No such key: title

>    1 | vars.filed + vars.outOfScope.map(x, {"title": x.title, "url": "not confirmed as filed: chec
warn  RULE  GAP           Lane/StopLane: 438 of 737 cases match no rule with every form answered and no re-ask, e.g. results=absent; todo="x"; filed=absent; fixed=absent; checkout="x"; release=absent; issues=[{"ref":"acme/core#1","title":"Issue 1","kind":"bug","position":1,"buildsOn":[],"notes":""},{"ref":"acme/core#2","title":"Issue 2","kind":"bug","posi
warn  RULE  SET FAILS     Lane/StopLane: laneStopped: its when holds but its set or reason fails in 438 cases, e.g. results=absent; todo="x"; filed=absent; fixed=absent; checkout="x"; release=absent; issues=[{"ref":"acme/core#1","title":"Issue 1","kind":"bug","position":1,"buildsOn":[],"notes":""},{"ref":"acme/core#2","title":"Issue 2","kind":"bug","posi: Expression of type 'string' cannot be range of a comprehension (must be list, map, or dynamic).

>    1 | (has(vars.resu
warn  RULE  SET FAILS     Lane/Next: nextBatch: its when holds but its set or reason fails in 285 cases, e.g. todo=["x"]; blocked=false; batch=[]; results=[]; batchSize=7: No such key: position

>    1 | vars.todo.filter(x, x.position < vars.todo[0].position + params.batchSize)
             
warn  RULE  SET FAILS     Lane/Next: nextIssue: its when holds but its set or reason fails in 285 cases, e.g. todo=[]; blocked=false; batch=["x"]; results=[]; batchSize=7: No such key: ref

>    1 | vars.batch.filter(x, x.ref != vars.batch[0].ref)
                                ^
warn  RULE  GAP           Lane/AskBranch: 36 of 253 cases match no rule with every form answered and no re-ask, e.g. branch expired; usedBranches=[]; results="x"; todo="x"; branchNow=""; issues=[{"ref":"acme/core#1","title":"Issue 1","kind":"bug","position":1,"buildsOn":[],"notes":""},{"ref":"acme/core#2","title":"Issue 2","kind":"bug","position":2,"build
warn  RULE  DECLINE       Lane/AskBranch: 72 cases decline a form no rule takes (the engine asks it again), e.g. branch declined; usedBranches=[]; results="x"; todo="x"; branchNow=""; issues=[{"ref":"acme/core#1","title":"Issue 1","kind":"bug","position":1,"buildsOn":[],"notes":""},{"ref":"acme/core#2","title":"Issue 2","kind":"bug","position":2,"buil
warn  RULE  SET FAILS     Lane/AskBranch: branchRefused: its when holds but its set or reason fails in 108 cases, e.g. branch declined; usedBranches=[]; results="x"; todo="x"; branchNow=""; issues=[{"ref":"acme/core#1","title":"Issue 1","kind":"bug","position":1,"buildsOn":[],"notes":""},{"ref":"acme/core#2","title":"Issue 2","kind":"bug","position":2,"buil: Expression of type 'string' cannot be range of a comprehension (must be list, map, or dynamic).

>    1 | (has(vars.resu
warn  RULE  SET FAILS     Lane/Fix: stuck: its when holds but its set or reason fails in 3 cases, e.g. event="stuck"; issue="x"; current.ref="x"; ci=absent; head=absent; pr=""; failingTest=absent; filed=absent; filedByLane=[]; why="The list's order is a product decision nobody has taken: choose one.": No such key: filed

>    1 | vars.filed + (has(vars.filedByLane) ? vars.filedByLane : []).filter(i, !vars.filed.exists(k
warn  RULE  SET FAILS     Lane/Fix: handedBack: its when holds but its set or reason fails in 3 cases, e.g. event="handedBack"; issue="x"; current.ref="x"; ci="green"; head="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"; pr="https://github.com/acme/core/pull/10x"; failingTest="a test for x failed on main before the fix"; filed=absent; filedByLane=[];: No such key: filed

>    1 | vars.filed + (has(vars.filedByLane) ? vars.filedByLane : []).filter(i, !vars.filed.exists(k
warn  RULE  GAP           Lane/ReadVerdict: 60 of 62 cases match no rule with every form answered and no re-ask, e.g. filed=[]; current.ref=absent; gate.json
warn  RULE  SET FAILS     Lane/ReadVerdict: cleared: its when holds but its set or reason fails in 36 cases, e.g. filed=[]; current.ref=absent; gate.json: No such key: head

>    1 | parse(files["gate.json"]).head
                                   ^
warn  RULE  SET FAILS     Lane/ReadVerdict: waiting: its when holds but its set or reason fails in 12 cases, e.g. filed=[]; current.ref=absent; gate.json: No such key: head

>    1 | parse(files["gate.json"]).head
                                   ^
warn  RULE  SET FAILS     Lane/Land: merged: its when holds but its set or reason fails in 3 cases, e.g. event="merged"; landed="x"; current.ref="x"; mergeCommit="dddddddddddddddddddddddddddddddddddddddd"; recordUrl="x#issuecomment-1"; issueClosed=true; results=absent; current.title=absent; pr="x"; fixed=absent; fixedHere=absent; refusal=absen: No such key: results

>    1 | vars.results + [{"ref": vars.current.ref, "title": vars.current.title, "pr": vars.pr, "st
warn  RULE  GAP           Lane/RecordHeld: 105 of 107 cases match no rule with every form answered and no re-ask, e.g. results=[]; current.ref=absent; current.title=absent; openPr="none"; pr=""; holdSteps=""; holdWhy=""
warn  RULE  SET FAILS     Lane/RecordHeld: recorded: its when holds but its set or reason fails in 105 cases, e.g. results=[]; current.ref=absent; current.title=absent; openPr="none"; pr=""; holdSteps=""; holdWhy="": No such key: ref

>    1 | vars.results + [{"ref": vars.current.ref, "title": vars.current.title, "pr": vars.openPr.star
warn  RULE  SET FAILS     Lane/VersionPr: versionReady: its when holds but its set or reason fails in 6 cases, e.g. event="versionReady"; versionPr="https://github.com/acme/core/pull/200"; versionHead="eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"; versionCi="green"; packages=[{"name":"@acme/core","version":"1.4.0","brandNew":false},{"name":"@acme/api-types": No such key: filed

>    1 | vars.filed + (has(vars.filedAtRelease) ? vars.filedAtRelease : []).filter(i, !vars.filed.ex
warn  RULE  GAP           Release/ReadVerdict: 87 of 89 cases match no rule with every form answered and no re-ask, e.g. repo="acme/core"; gate.json
warn  RULE  SET FAILS     Release/ReadVerdict: cleared: its when holds but its set or reason fails in 51 cases, e.g. repo="acme/core"; gate.json: No such key: head

>    1 | parse(files["gate.json"]).head
                                   ^
warn  RULE  SET FAILS     Release/ReadVerdict: waiting: its when holds but its set or reason fails in 18 cases, e.g. repo="acme/core"; gate.json: No such key: head

>    1 | parse(files["gate.json"]).head
                                   ^
warn  RULE  SET FAILS     Release/WaitPublish: jobGreen: its when holds but its set or reason fails in 126 cases, e.g. event="jobGreen"; jobUrl="~"; filed=["x","y"]; filedAtRelease="x"; missing=[]; failure=absent; packages=[{"name":"@acme/core","version":"1.4.0","brandNew":false}]; repo="acme/core": Expression of type 'string' cannot be range of a comprehension (must be list, map, or dynamic).

>    1 | vars.filed + (
warn  RULE  SET FAILS     Release/WaitPublish: jobFailed: its when holds but its set or reason fails in 75 cases, e.g. event="jobFailed"; jobUrl="~"; filed=["x","y"]; filedAtRelease="x"; missing=absent; failure="~"; packages=[{"name":"@acme/core","version":"1.4.0","brandNew":false}]; repo="acme/core": Expression of type 'string' cannot be range of a comprehension (must be list, map, or dynamic).

>    1 | vars.filed + (
warn  DATA  READ BEFORE WRITE Followup/Gather shared:lanes/*.json: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Collect:nothingCollected)
warn  DATA  READ BEFORE WRITE Followup/Summarise shared:releases/*.json: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Collect:nothingCollected Gather:gathered NextLayer:layerHeldBack)
warn  DATA  READ BEFORE WRITE Followup/CommitNote file:/handoff.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Collect:nothingCollected Gather:gathered NextLayer:layerHeldBack Summarise:summarised Compose:noTicket WriteNote:noteWritten)
warn  DATA  READ BEFORE WRITE Followup/CommitNote notePath: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Collect:nothingCollected Gather:gathered NextLayer:layerHeldBack Summarise:summarised Compose:noTicket WriteNote:noteWritten)
warn  DATA  READ BEFORE WRITE Lane/Fix file:/lane-brief.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Prepare:prepared Next:nextIssue)
warn  DATA  READ BEFORE WRITE Lane/VersionPr publishing: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Prepare:failed StopLane:mergedLeft)
warn  DATA  READ BEFORE WRITE Release/WaitPublish mergeCommit: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Begin:releaseOpened Gate:gateEnded ReadVerdict:cleared NewPackages:knownPackages Merge:merged)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 9 of 9
PASS       all-aside (nothingToDo)
PASS       all-taken (nothingToDo)
PASS       batches (completed)
PASS       branch-refused (waitingOnHuman)
PASS       gate-verdicts (waitingOnHuman)
PASS       listed (completed)
PASS       open-pull-request (waitingOnHuman)
PASS       plain (completed)
PASS       release-failures (waitingOnHuman)

## generated paths (check.sh --static --paths)
time: validate 98 ms, reach 9 ms, triggers 4849 ms, dataflow 41 ms, paths 12483 ms; total 17521 ms (engine load 41 ms)
  warnings: 20 RULE SET FAILS, 8 RULE GAP, 1 RULE DECLINE, 7 DATA READ BEFORE WRITE
                              
     
             
                                ^
                                   ^
                                   ^
                                   ^
                                   ^
paths: 1 generated for Followup (0 pass, 1 fail), 18 not generated; ends 0/3, decision branches 1/16; rows merged into 1 standins.json
  FAIL paths/gen-checkFailed.json  branch Collect:collected (checkFailed, 3 steps, 0 answers): error P3 Lane Lane/scripted/index.ts: exports "_system", which names no state / error P3 Release Release/scripted/index.ts: exports "_system", which names no state
  not generated end waitingOnHuman (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated end nothingToDo (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated end completed (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch Collect:nothingCollected (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch Claim:claimed (Followup/Lanes: no child end makes its join take lanesEnded)
  not generated branch Claim:allTaken (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch NextLayer:layerHeldBack (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch NextLayer:layerDue (Followup/NextLayer: the simulated data takes noneToRelease, not layerDue (the route's earlier inputs decide it))
  not generated branch NextLayer:noneToRelease (Followup/Compose: the simulated data takes ticketGiven, not noTicket (the route's earlier inputs decide it))
  not generated branch Compose:ticketGiven (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch Compose:noTicket (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch WriteNote:noteWritten (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch WriteNote:noteNotNeeded (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch TicketLeft:ticketDue (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch TicketLeft:ticketComplete (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch Report:waitingOnHuman (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch Report:nothingToDo (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
  not generated branch Report:completed (Followup/NextLayer: the simulated data takes noneToRelease, not layerHeldBack (the route's earlier inputs decide it))
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
