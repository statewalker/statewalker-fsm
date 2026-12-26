# Analysis: Follow-up

Goal: "Resolve a set of follow-up issues across projects, one by one: claim, fix, gate, merge, release, hand off." Each issue "ends **merged and closed**, or **waiting on human** with the exact steps the human must take".

Three levels: the **run** (all repositories), a **lane** (one repository, parallel), a **gated pull request** (an issue's, or a repository's version pull request; the same gate serves both: "Run the gate on it like any other pull request"). `(qN)` marks a point settled under `## Answers`.

A repository's lane and its release run in one child: releases take turns across repositories while other lanes still work, so a pull request may wait for a lower layer's release (q1) and one lane waiting for a person holds up no other (q4).

## Cast

| Role | What it does | Note |
|---|---|---|
| `human` | "Start from what the human names"; gives "another branch name"; "a human must publish its first version and add its npm trusted publisher"; receives the report "leading with what is blocked on them" | starts the run (its input is the start parameters); `out of run` for the steps under every `Waiting on human` end |
| `session` ("you", an agent) | collects, groups and orders issues; prepares repositories; writes the brief, starts lanes; "**you** run [the gate] for every pull request"; "**Judge** every finding yourself"; sends the verdict; "**You** merge" the version pull request; confirms npm; hands off | the only role judging findings |
| `lane` (an agent) | "one subagent working one repository's issues strictly in sequence": tests first, fix, pull request, handback; applies verdict fixes; "posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | one per repository; "lanes have no Agent tool to launch a reviewer" |
| `reviewer` (an agent) | "**one fresh reviewer**" per handback; tries "to break it"; returns findings as text; never judges or merges | a new one per handback |
| `CI` (a service) | runs the check runs on a head and the `publish` job | outside; waited for |

`npm`, the code host and the tracker are outside systems, not participants.

## Data

| Entity / value | Content | Written by → read by |
|---|---|---|
| Start parameters | "a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references"; whether the session is "In the cloud"; the session branch name | human → session |
| Lanes plan | every issue in "exactly one ordered lane, or … set aside with a stated reason"; repositories in layer order; issues in order; which repositories, packages or issues depend on a lower layer's (q1, q2) | session (CollectIssues) → PrepareRepositories, StartLanes, release turns and holds, CheckpointRoot |
| Repository notes | checkout, "deferred bugs", "release mechanics": "the version pull request, the publish job, how a first publish works"; "first publish needed" | session (PrepareRepositories) → lane prompts, release decisions |
| Lane brief and prompt | the brief from `LANE-BRIEF.md`; "its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or "first publish needed""; its batch, and whether it is the last | session (StartLanes) → lane |
| Branch name | "one branch name per repository: the session branch", or the replacement the human gives | start parameter / human → lane |
| Handback | "a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | lane → session, reviewer |
| Review request | the named risk; on a re-verification "only the fix diff since the last reviewed commit, with the earlier records attached" | session → reviewer |
| Findings | each finding with evidence, as text | reviewer → session |
| Verdict | "each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision"; pass number; exact human steps when waiting | session → lane, routing, CheckpointRoot |
| Issue result | merged and closed (pull request, merge commit, record), or `Waiting on human` with steps; gate findings fixed before merging | lane → next-issue decision, CheckpointRoot |
| Release result, shared across repositories | `released`, `waitingOnHuman` or `nothingToRelease`; version pull request, merge commit, publish result, versions `npm view` shows, or the waiting comment | session → WaitForLowerRelease, WaitForReleaseTurn, CheckReleaseHolds, CheckpointRoot |
| Issues filed along the way | flakes and problems outside scope, with links | lane / session → CheckpointRoot |
| Handoff note and report | "a table of issue → pull request → release"; "the gate findings that were fixed before merging"; "every issue filed along the way"; "the numbered **Waiting on human** list" | session → human, next session |

## Outside

| Resource | What the process does with it |
|---|---|
| Issue tracker(s), one per project | read issues, claims, duplicates; claim; comment `Waiting on human…`, `Progress:`, the note's link; close; label `ready-for-human`; file new issues "after a duplicate check" |
| Code host, repositories | `add_repo` with `access: "push"`, clone, register; branches, `--force-with-lease`; pull requests, gate records, merge with `expectedHeadSha` |
| CI | read the check runs, wait; "Re-run only the failed jobs"; wait for the `publish` job |
| npm registry | "Confirm the new versions with `npm view`"; nothing is published by an agent directly |
| `docs/process/README.md` (landing order, release), `docs/process/merging.md` (gate, rubric), `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (claims, "Checkpoints") | "Read those four before step 1"; prompts point at them and do not restate them ("This skill repeats none of them") |
| `docs/projects.md` | the project table giving the layers |
| `docs/process/handoffs.md` | "When to write a note" |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | the briefs; not beside the source, so parameters with fakes |
| Each repository's `PUBLISHING.md` or `ci.yml` | release mechanics; the steps of a first publish |
| Scratchpad; a subject's `handoffs/` folder; "the session's root pull request" | lane brief; note, committed there |

## States

### Run

| State | Kind | Role | Source's words | Events → target |
|---|---|---|---|---|
| CollectIssues | agent work | session | First reads "those four before step 1". "For each issue, check three things: it is open; it has no live claim; it is not a duplicate"; "Group the issues by repository. Order the repositories by layer"; within one: "bugs before features", "an issue that another one builds on before that other one", "by issue number". Done "when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `collected` → PrepareRepositories; `nothingToDo` (all set aside) → CheckpointRoot |
| PrepareRepositories | agent work, over each repository | session | "In the cloud, attach it … clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `prepared` → StartLanes |
| StartLanes | agent work | session | "Write the lane brief … into the scratchpad"; the prompts; "Split a lane of more than about seven issues into sequential batches"; "The last batch owns the release" | `briefed` → RunRepositories |
| RunRepositories | parallel, one child per repository: its lane, then its release | session starts them, lanes work | "Start one background lane per repository, all at once"; "none of their issues overlap"; "lower layers merge and release first" (releases take turns, q1) | `repositoriesDone` (every child ended, whichever way) → CheckpointRoot |
| CheckpointRoot | agent work | session | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines". Without a root ticket (q8) nothing is posted and none is created | `checkpointed` → DecideNote |
| DecideNote | decision | session | "only when the issues can't hold what is left" | `noteNeeded` → WriteNote; `issuesHoldIt` → MarkRootTicket |
| WriteNote | agent work | session | the note's four parts; "commit it in the session's root pull request"; "Keep it to what the next session needs"; "comment one line on the root ticket linking the note" (skipped without a root ticket, q8) | `noteWritten` → MarkRootTicket |
| MarkRootTicket | agent work, on a condition: only when the waiting list is not empty and there is a root ticket (q8) | session | "label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `marked`, `nothingWaiting` or `noRootTicket` → ReportToHuman |
| ReportToHuman | agent work (a message; no answer is awaited) | session | "report the same to the human, leading with what is blocked on them"; it always carries the issue → pull request → release table and the numbered waiting list (q8) | `reported` with an empty list → end `resolved`; with a non-empty list → end `waitingOnHuman` |

### Lane (one repository)

| State | Kind | Role | Source's words | Events → target |
|---|---|---|---|---|
| PickNextIssue | decision (code) | lane | "strictly in sequence"; "starts its next issue"; "sequential batches" | `picked`, the branch being free → ClaimIssue; `branchBlocked` (issues left, last pull request open) → AskBranchName; `noneLeft` → lane part `issuesDone`, then CheckRelease |
| ClaimIssue | agent work | session | "the session claims each issue"; `issue-tracker.md` "defines the claims" | `claimed` → FixIssue; `alreadyClaimed` (someone took it since collecting) → set aside with its reason, PickNextIssue |
| FixIssue | agent work | lane | `prevention.md` "requires tests first"; the branch is restarted "from `origin/main` only after its previous pull request has **merged**", pushed "with `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead"; opens the pull request. Later visits: apply the verdict's fixes or repair CI | `pullRequestReady` → WaitForCi; `needsLowerRelease` (it needs a lower layer's unreleased change) → WaitForLowerRelease |
| WaitForLowerRelease | wait | session | "lower layers merge and release first" (q1) | `lowerReleased` → FixIssue (take the released version, push), then WaitForCi; `lowerBlocked` (that release ended without releasing it) → MarkWaiting, naming the blocked release |
| WaitForCi … MarkWaiting | the gated pull request, below | | | `merged` → PickNextIssue; `waitingOnHuman` → PickNextIssue |
| AskBranchName | person's step | human | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `named` → PickNextIssue (the rest uses the new branch); `declined` → lane part `laneStopped`, the rest listed as waiting on human with the open pull request that blocks them, then CheckRelease (q4, q5) |

### Gated pull request (issue or version pull request)

| State | Kind | Role | Source's words | Events → target |
|---|---|---|---|---|
| WaitForCi | wait | CI | "once CI on that head is green"; "background until-loop … with a long timeout" | `green`, a head needing review → ReviewPullRequest; `green`, a head whose verdict was merge after a fix → MergePullRequest; `red` → FixIssue; `flaked` → RerunFailedJobs; `expired` (60 minutes) or three attempts used up → MarkWaiting, with the failing job and what was tried (q6) |
| RerunFailedJobs | agent work | lane | "Re-run only the failed jobs, and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue" | `rerun` → WaitForCi |
| ReviewPullRequest | agent work, a fresh session per visit | reviewer | "Name the risk the change carries, and ask the reviewer to try to break it: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys"; "A re-verification pass reviews only the fix diff" | `reviewed` → JudgeFindings |
| JudgeFindings | agent work with a verdict | session | "**Judge** every finding yourself, by the rubric" (the three rules under Gaps G13); "**Send the verdict** to the lane" | `merge` (nothing to fix) → MergePullRequest; `mergeAfterFix` (fixes, none critical) → FixFindings; `reverify` (critical fix, passes left) → FixFindings; `reproduce` (evidence bypasses the production path) → ReviewPullRequest, same pass; `waitingOnHuman` (a human is needed, or critical still open after pass three) → MarkWaiting |
| FixFindings | agent work | lane | "for each fix, the exact record row"; "cheap fail-open fixes ride along in the same pull request" | `fixed` → WaitForCi (then merge or review, as the verdict said) |
| MergePullRequest | agent work | lane for an issue; session for a version pull request | "posts the record, merges with `expectedHeadSha`, closes the issue"; "**You** merge it" | `merged` → end `merged`; `headMoved` (merge refused: head is not the expected SHA) → WaitForCi |
| MarkWaiting | agent work | lane for an issue; session for a version pull request | "left open with `Waiting on human` on its issue"; "with the exact steps the human must take" | `marked` → end `waitingOnHuman` |

### Release (one repository)

| State | Kind | Role | Source's words | Events → target |
|---|---|---|---|---|
| CheckRelease | decision (code) | session | "A lane's last step hands back its repository's version pull request" | `versionPending` (something merged here, also when the lane stopped or issues wait) → WaitForReleaseTurn; `nothingMerged` → end `nothingToRelease` (q5) |
| WaitForReleaseTurn | wait | session | "lower layers merge and release first" (q1) | `turnCame` → PrepareVersion. The turn comes when no other release runs and each lower-layer repository has ended its release; a lower one stalled at AskBranchName is passed over unless this repository depends on it (q4) |
| PrepareVersion | agent work | lane (its last batch); done for what merged even if the lane stopped (q5) | "The last batch owns the release"; hands back the "version packages" pull request | `handedBack` → the gate from WaitForCi; `nothingReleasable` (no version pull request) → end `nothingToRelease` (q5) |
| gate | as above | | "Run the gate on it like any other pull request" | passed → CheckReleaseHolds; `waitingOnHuman` → end `waitingOnHuman` |
| CheckReleaseHolds | decision | session | "**A brand-new package**"; "holds back that package's dependents too" (q2) | `brandNew` → AskFirstPublish (names a blocked dependency too, if there is one); `dependsOnBlocked` → HoldRelease; `clear` → MergeVersion |
| HoldRelease | agent work | session | leave the version pull request open; `Waiting on human`, naming the blocked release (q2) | `commented` → end `waitingOnHuman` |
| AskFirstPublish | agent work | session | "Leave the version pull request … open, because its publish would 404. Comment `Waiting on human: first publish of <package>` with the repository's own steps" | `commented` → end `waitingOnHuman` |
| MergeVersion | agent work | session | "**You** merge it" | `merged` → WaitForPublish; `headMoved` → WaitForCi |
| WaitForPublish | wait | CI | "wait for the `publish` job on the merge commit, using a background until-loop" | `published` → ConfirmVersions; `notFound` (404 for an existing package) → AskTrustedPublisher; `flaked` (first time) → RerunPublishJob; `publishFailed` (other failure, or flaked again) or `expired` → MarkReleaseWaiting (q7) |
| RerunPublishJob | agent work | session | "Re-run only the failed jobs, and file the flake in the project's tracker" (q7) | `rerun` → WaitForPublish |
| ConfirmVersions | agent work / check | session | "Confirm the new versions with `npm view`. A green job is not proof that npm serves the versions" | `served` → end `released`; `notServed` after the bound → MarkReleaseWaiting (q7) |
| AskTrustedPublisher | agent work | session | "Comment the `npm trust github …` commands and "re-run the failed publish job". No code change is needed" | `commented` → end `waitingOnHuman` |
| MarkReleaseWaiting | agent work | session | implied by "**waiting on human** with the exact steps"; says what was seen and links the job, never reports it as released (q7) | `marked` → end `waitingOnHuman` |

The version pull request must not be merged by the gate before CheckReleaseHolds: for it, `merge` leads to CheckReleaseHolds, and MergeVersion is its only merge.

Rules true in every lane, reviewer and session state (prompt text, not states):
- "Problems outside an issue's scope … become new issues in the project's own tracker, after a duplicate check. They never ride along in an unrelated pull request."
- "give each its own ports (port 0)"; "reviewers work in their own scratch clones, never in a lane's checkout"; "stop only processes you started yourself, never by name"; "return their findings as text in their final message".

## Ends

| Level | End | What must hold |
|---|---|---|
| Run | `resolved` | every issue is merged and closed or set aside with a reason; every repository with merged work is released and confirmed, or had nothing to release; root ticket checkpointed if there is one; report sent; the waiting list is empty |
| Run | `waitingOnHuman` | the same work done as far as it goes; every blocked item has its `Waiting on human` comment and exact steps; root ticket, if there is one, labelled `ready-for-human` (Wayfinder: commented); report leads with the numbered list. Hands to the human, `out of run` |
| Lane part (its release follows) | `issuesDone` | each issue merged and closed, waiting on human, or set aside |
| Lane part (its release follows) | `laneStopped` | no new branch name; unstarted issues listed as waiting on human, with the pull request that blocks them; the open pull request untouched |
| Pull request | `merged` | "merged with its record posted"; issue closed (issue pull request) |
| Pull request | `waitingOnHuman` | "left open with `Waiting on human` on its issue" |
| Release | `released` | version pull request merged, `publish` green, `npm view` shows the new versions |
| Release | `waitingOnHuman` | comment with the exact steps; for a brand-new package or a held dependent the version pull request is still open |
| Release | `nothingToRelease` | nothing merged in this repository, or nothing releasable changed |

Engine failures: `failed` from agent states, `timedOut` only where a state has a time limit, `childFailed` from RunRepositories and the gate child. One failed repository, which counts as a blocked release for its dependents, must not lose the others: it is carried to CheckpointRoot as an item needing the human. Failures of the run's own agent states end the run `failed`.

## Loops

| Loop | Bound / who ends it |
|---|---|
| Next issue in a lane | the ordered list is empty, or the lane stops |
| Batches of one lane | at most seven issues each, in sequence |
| Release turns | each repository once, lower layers first |
| Review → judge → fix → re-review | "at most three passes", the first review counted (q3) |
| Reproduce through the production path | once per pass; still no real evidence: the session treats the fix as unproven, a critical finding |
| CI red → repair | three attempts in total per pull request, then waiting on human (q6) |
| Flake → re-run failed jobs | counted in the same three attempts (q6) |
| Blocked branch → ask for a name | the human ends it by declining |
| `npm view` until served | five checks (q7) |
| Flaked publish job → re-run | once (q7) |

## Waits

| Wait | For | Duration |
|---|---|---|
| WaitForCi | check runs on the head | "a long timeout", no figure: 60 minutes (q6) |
| WaitForPublish | the `publish` job on the merge commit | "a long timeout", no figure: 60 minutes (q7) |
| ConfirmVersions | npm serving the versions | none given: five checks, one minute apart (q7) |
| AskBranchName | the human's answer | none given: no deadline (q4); other lanes, gates and releases go on, CheckpointRoot waits for it |
| WaitForLowerRelease | the lower release it needs to end | no own limit; ends on any outcome of that release (q1) |
| WaitForReleaseTurn | the release turn | no own limit (q1) |
| RunRepositories | all repositories | no own limit |

First publish, trusted publisher and other `Waiting on human` items are **not** waited for: the comment is the end.

## Gaps

### Settled here

- **G1, who merges.** Step 4 has the lane merge, step 5 says "**You** merge it" for the version pull request. The specific one wins: session for version, lane for issues.
- **G2, who claims.** "the session claims each issue" is the only sentence on it: the session does, when the issue's turn comes, so no claim is held on unstarted work.
- **G3, first publish and the gate.** "Run the gate … Then" orders the gate first, and the version pull request of a brand-new package stays open after it.
- **G4, one brand-new package among several.** "Leave the version pull request that would release it open": the whole pull request stays open.
- **G5, "merge after a fix" with nothing to fix.** Merge at once; the source lists no separate decision.
- **G6, CI after a fix.** A handback needs CI green "on that head", so every fixed head waits for CI again; only a critical fix is reviewed again.
- **G7, branch blocked by the last issue.** The ask is for "the rest of that lane": with no issue left, nobody is asked.
- **G8, "about seven".** More than seven issues is split into batches of at most seven.
- **G9, every issue set aside.** Not covered: no lanes or releases; checkpoint and report with the reasons, end `resolved`.
- **G10, set-aside issues.** The opening allows two endings per issue, step 1 a third. Step 1 is more specific; set-aside issues appear in the report with their reason and are not on the waiting list.
- **G11, checkpoint and note both carry "the table below".** The checkpoint always has the table; the note only when needed. The report always covers all four parts.
- **G12, "In the cloud".** Attaching applies to cloud sessions only; elsewhere cloning and registering remain. A condition inside PrepareRepositories, no route.
- **G13, judging rules, for the JudgeFindings prompt in full.** (1) "newly grants authority to requests that did not have it is class d", even with no data loss shown; "the responses are unreadable" does not lower it. (2) "A test that exercises the code without the production path … is not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies." (3) ""below the gate" note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request."
- **G14, publish blocked by a missing trusted publisher.** Comment and end; the re-run is the human's, `out of run`.
- **G15, critical finding on a version pull request.** Same gate, same three passes; its fixes are the lane's.
- **G16, a pull request needing a lower layer's release** (from q1). It waits before CI and the gate, since the fix can only be proven on the released version; its lane waits with it, as its pull request holds the branch.
- **G17, "one at a time" against "releases go on"** (from q1 and q4). A lower repository stalled on a branch name is passed over by those not depending on it, and releases when its lane ends.

### Out of scope or not a state

- `disable-model-invocation: true` and the front matter: only the source's own skill loader reads them.
- "because lanes have no Agent tool to launch a reviewer": a reason in the source's runtime; kept only as the rule that the session runs the gate.
- "Launch … in the background", "background bash until-loop", "Pollers in the foreground hit the 10-minute limit": mechanics of the source's runtime; the engine's waits and parallel children replace them, the long timeout stays.
- "so one agent's context does not have to hold them all": the reason for batches; the split is kept.
- "This skill repeats none of them": about the skill's text; kept as prompts pointing at the four documents.

## Answers

- **q1** (owner): lanes fix and gate in parallel and merge as gates pass; repositories release one at a time, lower layers first; a pull request needing a lower layer's unreleased change waits for that release. Decides RunRepositories, WaitForLowerRelease, WaitForReleaseTurn.
- **q2** (owner): only dependents of a blocked release wait, version pull request open and `Waiting on human` naming that release; all others release. Decides CheckReleaseHolds, HoldRelease.
- **q3** (owner): three reviews in total, the first included; a critical finding open after the third leaves the pull request open and its issue `Waiting on human`. Decides JudgeFindings and its loop.
- **q4** (owner): no deadline; only that lane is held up; on a decline it stays stopped and its remaining issues are `Waiting on human` with the blocking pull request; never restart the branch over it. Decides AskBranchName.
- **q5** (owner): whatever merged is released, gated as usual, also after a stopped lane; nothing merged or nothing releasable means no release; first-publish and dependency holds still apply. Decides CheckRelease, PrepareVersion.
- **q6** (owner): 60 minutes per wait, three attempts in total, then the issue is `Waiting on human` with the failing job and what was tried; a flake re-runs only the failed jobs and is filed. Decides WaitForCi, RerunFailedJobs.
- **q7** (owner): at most 60 minutes for the job, one re-run of only the failed job if it looks like a flake, five npm checks one minute apart, then `Waiting on human` with what was seen and the job link, never reported as released; the 404 cases keep their own steps. Decides WaitForPublish, RerunPublishJob, ConfirmVersions, MarkReleaseWaiting.
- **q8** (owner): without a root ticket, skip its comments and label and create none; the report carries the table and the numbered waiting list; comments on individual issues stay; the note only when needed. Decides CheckpointRoot, WriteNote, MarkRootTicket, ReportToHuman.
