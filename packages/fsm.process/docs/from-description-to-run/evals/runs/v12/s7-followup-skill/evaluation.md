# Evaluation: s7-followup-skill, v12 (Formalize export)

The evaluator reran this in `/tmp/claude-0/s/095379950585/scratchpad/fzi/v12/s7-followup-skill/eval/s7-followup-skill/`. The copies there are:

- `scripts/`: a frozen copy of the scripts;
- `a` and `b`: work copies;
- `c`: a static copy;
- `d`: a real-agent copy, with stand-in process docs, briefs, a fake `gh` that answers every issue as closed, and `paths/real-setaside.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate` gives `valid: FollowUp, IntakeIssueCheck, PrepareRepository, RunLane` with no warnings. `build` is ok. |
| C2 | 0 | The export has no `paths/`. `check.sh a`/`b` give LAYERS FAILED (65 ROUTE MODEL findings). `--static --paths c`: `10 error(s), 60 warning(s)`, 62/64 states reached. The generator made only `gen-checkFailed-1` and `gen-checkFailed-2` (both pass). The main end, handedOff, is never reached: ends 0/1, branches 4/20. No path covers the lanes, the gate, waiting on human or the release order. |
| C3 | 2 | Most of the source is mapped: intake checks per issue, ordered lanes by layer, claims, brief files, batches of about 7, CI fix and flake bounds, gate passes ≤3, version pull request after lower layers, npm view, first-publish and trusted-publisher comments, checkpoint/handoff/label, and the report. Two points are lost. (1) The gate moved from the session into each lane's LandPullRequest; MAPPING calls it "moved" but no question was asked. (2) PrepareRepository is an orphan library process: no state spawns it, and FollowUp/PrepareRepositories duplicates it. |
| C4 | 2 | The hierarchy is good: phase composites Intake/Lanes/HandOff, a spawned child per issue (IntakeIssueCheck, forEach over issueList) and per lane (RunLane, forEach over lanePlans), and LandPullRequest as a composite. People are asks (AskBriefFiles, AskBranchName). Routes are triggers (RouteVerdict, RoutePublish, WorkIssue, DecideLabel). Two faults: waits are agents (AwaitRegistry "Wait 300 seconds…", AwaitLowerReleases polling shared data instead of a join trigger), and there are no scripted stand-ins. Tiers are listed below. |
| C5 | 2 | Descriptions and events are well named and the MAPPING lint is ok, but there are 65 ROUTE MODEL findings: for most RunLane states the chart and the model disagree on where an event leads. |
| C6 | 1 | Triggers read their watch keys, and the loops are bounded (maxGatePasses, maxCiFixes, maxCheckRounds, maxVersionChecks, maxIssuesPerLane, maxRepositories). But static finds 5 RULE SET FAILS on absent keys (`issue`, `branchName`, `lowerRepositories`), 3 NO CASE, 1 GAP and 10 RULE AGENT EVENT warnings. |
| C7 | 2 | `a` and `b` give identical output; the generated paths pass. |
| C8 | 1 | 3 Validate rounds, 12 rework agent calls (WritePhase revisions ×8, a sendBack on Slice, Inventory ×1, ...). Wall time is 4259 s, the expert waited 92 s, so machine time is 4167 s, at a cost of $23.26 for 34 agent calls and two question rounds (29 + 1). Dead end: Draw failed and the export is `unverified`. |
| C9 | pass | `CHECK_LAYERS=0 check.sh d claude real-setaside` gives `PASS real-setaside (handedOff)`. Route: `CollectIssues -collected-> CheckIssues (IntakeIssueCheck ×1) -issuesChecked-> IntakeRecordChecks -issuesSorted-> LanesStart -lanesEnded-> DecideRoot -noRootTicket-> ReportToHuman -handedOff->`. The agents read the tracker only (`gh issue view/list`, `gh search`, `gh api …/timeline`). The report sets the issue aside with "Not open: acme/lib#1 was closed on 2026-12-01" and says that acme/lib had no release. The run is shallow: no lane state was run by a real agent. |

**Total: 13/24.**

## C4: tiers and effort

| State | Tier / effort |
| --- | --- |
| CollectIssues | small/low |
| OrderLanes | normal/medium |
| CheckBriefs | small/low |
| ClaimIssues | small/medium |
| PrepareRepositories | normal/medium |
| PlanLanes | normal/medium |
| CheckpointRoot | normal/medium |
| WriteNote | normal/medium |
| LabelRoot | small/low |
| CommentWayfinder | small/low |
| ReportToHuman | normal/medium |
| IntakeInspectIssue | normal/medium |
| PrepareBranch | small/medium |
| FixIssue | big/high |
| AwaitChecks | small/low |
| HandleFailedChecks | normal/medium |
| PrepareReview | normal/medium |
| ReviewChange | big/high |
| JudgeFindings | normal/high |
| ReproduceFix | big/high |
| SendVerdict | normal/medium |
| ApplyFixes | big/high |
| MergePullRequest | small/low |
| LeavePullRequestOpen | small/medium |
| ListUnstarted | small/low |
| HandBackVersion | small/medium |
| AwaitLowerReleases | small/low |
| CheckNewPackage | small/low |
| CommentFirstPublish | small/medium |
| MergeVersionPullRequest | small/low |
| AwaitPublish | small/low |
| HandleFailedPublish | normal/medium |
| ConfirmVersions | small/low |
| AwaitRegistry | small/low |
| CommentMissingVersions | small/low |
| CommentTrustedPublisher | small/medium |
| CheckoutRepository | normal/medium |

The tiers fit the work: big/high for the fix, the review, the reproduction and the fixes.

"Where this state sits", from `d/.home/real-setaside/runs/622a1f7a-…/instances/root.1/jobs/agent.IntakeInspectIssue.1.json`:

> Where this state sits
>
> - Part of the process FollowUp — Resolve the follow-up issues the human names, across repositories: claim, fix, gate, merge, release and hand off. Expected outcome: Every issue is merged and closed, waiting on human with exact steps, or set aside with a stated reason, and the human has the report.
> - Started by its state FollowUp › Intake › CheckIssues — Check for each issue of the list that it is open, has no live claim and is not a duplicate; set aside the others with the reason. Expected outcome: …
>   - variable `request` = "acme/lib#1" — …

## Path checks

The two generated paths pass. Both end in checkFailed (LanesStart:lanesEnded, DecideNote:noteNeeded), so neither proves the process. There were no AMBIGUOUS lines. Eighteen targets are `not generated`, each blocked at an earlier decision ("the simulated data takes rootNamed, not noRootTicket"). The handedOff end was reached only by the evaluator's real path.

## Expert answers

30 answers came in over two rounds, and they are honoured:

- no root ticket for a list;
- claims all at once, before the lanes;
- batches judged at about 7;
- bounds of 20 repositories and 20 issues;
- gate passes 3, first review included;
- the release waits for the lower layers;
- the remaining issues wait on human for the branch name, and the merged work is still released;
- a flake is rerun, any other publish failure waits on human;
- npm view is checked 3 times;
- a set-aside issue is reported with its reason (seen in the real run).

The one doubt is `outside:attach-outside-cloud`. The expert answered that the run uses an existing checkout or a clone, and FollowUp/PrepareRepositories does so, while the PrepareRepository process that expresses it is never spawned.

## Findings

See `evaluation.json`. The biggest loss: absent keys (SET FAILS) and missing cases were left in the export, Draw failed, and so the handedOff end is never reached by a generated path. This costs C2, C6 and C8.
