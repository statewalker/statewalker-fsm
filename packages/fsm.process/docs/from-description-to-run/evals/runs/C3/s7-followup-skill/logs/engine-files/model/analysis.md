# Analysis: Follow-up

Source: an agent skill (`followup`) by which one session drives many follow-up issues to an end. "Resolve a set of follow-up issues across projects, one by one: claim, fix, gate, merge, release, hand off." Points marked (G*n*) are explained in `## Gaps`; points marked (q*n*) are settled in `## Answers`.

Three nested units of work:

- the **run**: collect, prepare, lanes, releases, hand-off;
- one **lane per repository**, in parallel: "Start one background lane per repository, all at once";
- one **issue** at a time in a lane: "working one repository's issues strictly in sequence".

The **gate** is one piece shared by issue pull requests and version pull requests: "Run the gate on it like any other pull request."

## Cast

| Role | What it does | Source's words |
| --- | --- | --- |
| human | **starts the run** by naming a root ticket or a list of issues; gives another branch name when a lane is blocked; receives the final report. | "Start from what the human names"; "Ask the human for another branch name"; "report the same to the human" |
| human, after the run (`out of run`) | Takes the listed steps: first publish, trusted publisher, open pull requests. The run hands these over in end `waitingOnHuman` and does not wait for them. | "**waiting on human** with the exact steps the human must take"; "a human must publish its first version and add its npm trusted publisher" |
| session (agent; the source's "you") | Collects, claims, orders and prepares; briefs lanes; judges every finding and sends the verdict; merges version pull requests, confirms npm; hands off. | "the session claims each issue"; "The **gate** is the merge gate, which **you** run for every pull request"; "**Judge** every finding yourself"; "**You** merge it" |
| lane (agent, one per repository) | Fixes each issue tests first, opens the pull request, brings CI to green, hands back; applies the verdict's fixes, posts the record, merges, closes the issue; last, hands back the version pull request. | "A **lane** is one subagent working one repository's issues strictly in sequence."; "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" |
| reviewer (agent, a fresh one per pass) | Tries to break the change on its named risk and returns findings. It does not decide. | "Launch **one fresh reviewer**"; "ask the reviewer to try to break it" |
| CI (service, outside) | Runs checks on a head, and the `publish` job on a merge commit. | "once CI on that head is green"; "wait for the `publish` job on the merge commit" |
| npm registry (service, outside) | Serves, or does not serve, the published versions. | "Confirm the new versions with `npm view`" |

Session, lane and reviewer are separate actors in the source: "lanes have no Agent tool to launch a reviewer", and the reviewer is "fresh". Keep them split.

## Data

| Value | Content | Written by | Read by |
| --- | --- | --- | --- |
| root ticket, issue list (start parameters) | "a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references"; at least one is given | human | session: collect, hand off |
| session branch (start parameter) | "one branch name per repository: the session branch" | caller (assumed) | lane |
| runs in the cloud (start parameter) | "In the cloud, attach it with `add_repo` …" | caller (assumed) | session: prepare |
| lanes plan | Repositories in layer order; per repository its ordered issues, each with the issues it builds on (q7); per-issue notes: "the risk to watch, or 'first publish needed'" | session: collect | prepare, lanes, release order |
| set-aside list | Issue and reason: "or is set aside with a stated reason" | session: collect | hand off |
| repository facts | Checkout, deferred bugs, release mechanics: "the version pull request, the publish job, how a first publish works" | session: prepare | lane, release |
| lane brief | "Write the lane brief from LANE-BRIEF.md into the scratchpad"; the prompt "names its repository, its checkout, its ordered issues and any per-issue notes" | session: brief | lane |
| batches | Consecutive issues of one lane, at most seven each; "The last batch owns the release" | code or session: brief | lane |
| handback | "a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | lane | gate |
| last reviewed commit, earlier records | "reviews only the fix diff since the last reviewed commit, with the earlier records attached" | gate | reviewer from pass 2 |
| findings | Each finding, with the risk attacked, evidence and the reviewer's own severity | reviewer | session: judge |
| pass number | 1 to 3 | code | judge's route |
| verdict | "each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | session: judge | lane: land or fix; hand off |
| decision | "merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human" | session: judge | router |
| issue result | `merged` (pull request, merge commit) or `waitingOnHuman` (pull request if any, exact steps) | lane or gate | lane loop, release, hand off |
| another branch name | One text field | human | lane |
| version pull request | "its repository's version pull request ('version packages')"; its packages, versions, which are brand-new, and the lower-layer versions it needs (q1) | lane | gate, release |
| release result | `released` (versions npm serves), `nothingToRelease`, or `waitingOnHuman` with commands or steps | session: release | the releases of higher layers (q1), hand off |
| issues filed along the way | "every issue filed along the way": flakes and out-of-scope problems | lane, reviewer (as text), session | hand off |
| Waiting on human list | Numbered; each with exact steps | session: hand off (gathered from all results) | the final route, human |
| handoff note | Table of issue → pull request → release; findings fixed before merging; issues filed; numbered Waiting on human list | session, only when needed | next session (out of run) |

## Outside

| Resource | What the process does with it |
| --- | --- |
| Repositories (GitHub) | Attach with "`access: "push"`", "clone it, and register it"; push the lane's branch, restart it from `origin/main`; open and merge pull requests "with `expectedHeadSha`". |
| Issue tracker | Read root ticket and comments; check open, unclaimed, not a duplicate; claim; close; comment `Waiting on human: …`, `Progress:`; label `ready-for-human`; file new issues "after a duplicate check". |
| CI | Read check runs; "Re-run only the failed jobs"; wait for the `publish` job. |
| npm registry | "Confirm the new versions with `npm view`." |
| Process documents, read first | `docs/process/README.md` ("the landing order and the release"), `docs/process/merging.md` ("defines the gate"), `docs/process/prevention.md` ("requires tests first"), `docs/agents/issue-tracker.md` ("defines the claims"). "Read those four before step 1." |
| Other files | `docs/projects.md` (layers), each repository's "`PUBLISHING.md` or `ci.yml`", `docs/process/handoffs.md`, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md`. Their contents are not in the source (G14). |

Make the tracker, repositories, CI and npm parameters of the library, with a fake of each.

## States

### Run

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| CollectIssues | agent work | session | "it is open; it has no live claim; it is not a duplicate"; "Group the issues by repository. Order the repositories by layer"; "bugs before features", then what another builds on, then "by issue number"; "the session claims each issue". Done: "every issue sits in exactly one ordered lane, or is set aside with a stated reason". | `collected` → PrepareRepositories; `nothingToDo` (all set aside) → HandOff (G3) |
| PrepareRepositories | agent work, all repositories | session | "attach it…, clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `prepared` → BriefLanes; `nothingToDo` (none could be prepared) → HandOff (G4) |
| BriefLanes | agent work | session | "Write the lane brief"; "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes"; "Split a lane of more than about seven issues into sequential batches" | `briefed` (no issue in two lanes: "none of their issues overlap") → RunLanes |
| RunLanes | parallel children, one Lane per repository | lane | "Start one background lane per repository, all at once." | `lanesFinished` (every lane ended, blocked or not) → ReleaseRepositories |
| ReleaseRepositories | per-item children, one Release per repository, in sequence by layer | session | "so lower layers merge and release first"; a lower layer waiting on a human does not hold back the others, except a change needing its unreleased version (q1) | `releasesFinished` → HandOff |
| HandOff (composite) | see below | session | "### 6. Hand off" | `done`, `waitingOnHuman`, `nothingToDo` → same-named end |

### Lane (one repository)

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| NextIssue | decision (code) | lane | "strictly in sequence"; "starts its next issue"; an issue that builds on one waiting on human waits with it (q7) | `issueLeft` → FixIssue; `buildsOnWaiting` (the next issue builds on one that ended waiting on human) → PostWaiting; `noIssueLeft` → end `finished` |
| FixIssue | agent work | lane | "requires tests first"; "restarts that branch from `origin/main` only after its previous pull request has **merged**"; pushes `--force-with-lease`, else "merges the previous pull request's squashed head instead"; "hands back … once CI on that head is green" | `handedBack` → Gate; `blocked` (no green pull request possible, after re-running only the failed jobs to rule out a flake) → PostWaiting (q7) |
| Gate | child, shared (below) | session, reviewer | "Run the gate on every handback" | `merge` → LandPullRequest; `waitingOnHuman` → PostWaiting |
| LandPullRequest | agent work | lane | "merge after a fix"; "posts the record, merges with `expectedHeadSha`, closes the issue" | `merged` → NextIssue; `headMoved` (merge refused on the SHA) → Gate as another pass (G10) |
| PostWaiting | agent work | lane | "left open with `Waiting on human` on its issue", with "the exact steps the human must take". Also without a pull request: the reason and the steps, or the issue it waits with (q7) | `posted` → CheckBranch |
| CheckBranch | decision (code) | (decision) | "A pull request left open blocks the branch."; "before starting the rest of that lane" | `branchBlocked` (open pull request, issues left) → AskBranchName; `branchFree` (no pull request open, or no issue left) → NextIssue |
| AskBranchName | person's step (form, one field) | human | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `named` (non-empty, not a branch already used by this lane) → NextIssue; `invalidName` → AskBranchName; `declined` → SetRestAside; `unanswered` (every other lane has finished, a last 60 minutes have passed, and still no answer) → SetRestAside (q3, G8) |
| SetRestAside | agent work | lane | "The lane then stops for that repository and hands back." | `stopped` → end `stopped`. Each remaining issue is not started, gets its own `Waiting on human` comment and is listed, with the step: give a branch name, or settle the open pull request (q3, q5) |

Batches: a batch is a fresh agent context for the lane, run one after another; the queue of NextIssue spans them. Eight issues make two batches; seven make one.

### Gate (one pull request; used by Lane and Release)

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| ReviewChange | agent work, new session on every pass | reviewer | "**one fresh reviewer**"; "Name the risk the change carries" (identity and credentials, revocation, storage formats, published APIs, the release path, production deploys); "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `reviewed` → JudgeFindings |
| JudgeFindings | agent work with a decision | session | "**Judge** every finding yourself, by the rubric" (the three rules below); "**Send the verdict**" | `merge` (no critical finding open; lesser fixes named) → end `merge`; `fixCritical` (critical open, pass 1 or 2) → FixCritical; `reproductionNeeded` (test skips the production path, pass 1 or 2) → ReviewChange (G9); `waitingOnHuman` (critical open at pass 3, or the session decides so) → end `waitingOnHuman` |
| FixCritical | agent work | lane | "re-verify after a critical fix (at most three passes)" | `fixed` (new head, CI green) → ReviewChange, pass + 1; `blocked` → end `waitingOnHuman` |

Judging rules, all to reach the judge's prompt:

1. "A change that newly grants authority to requests that did not have it is class d. That holds even when no data loss is shown; 'the responses are unreadable' does not lower a newly opened hole."
2. "A test that exercises the code without the production path … is not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies."
3. "A reviewer's 'below the gate' note is upgraded to high when it fails open; cheap fail-open fixes ride along in the same pull request."

A high finding leads to "merge after a fix" with no new review; only a critical one leads to a re-verification.

### Release (one repository)

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| FindVersionPullRequest | agent work | lane | "A lane's last step hands back its repository's version pull request ('version packages')." | `handedBack` → Gate; `nothingToRelease` (nothing merged, or no version pull request) → end `nothingToRelease`. Asked for a stopped lane's repository too: its open pull request does not block the version pull request (q6) |
| Gate | child, shared | session, reviewer | "Run the gate on it like any other pull request." | `merge` → CheckLowerLayers; `waitingOnHuman` → PostReleaseWaiting |
| CheckLowerLayers | decision | session | "so lower layers merge and release first" (q1) | `needsUnreleased` (it needs a lower layer's version whose release ended waiting on human) → PostReleaseWaiting (pull request left open); `clear` → CheckFirstPublish |
| CheckFirstPublish | decision | session | "**A brand-new package:** a human must publish its first version" | `brandNew` → PostReleaseWaiting (pull request left open); `alreadyPublished` → MergeVersion |
| MergeVersion | agent work or code | session | "**You** merge it" (first applies and records the verdict's fixes, if any) | `merged` → WaitForPublish |
| WaitForPublish | wait with a timer | CI | "wait for the `publish` job on the merge commit" | `published` (green) → ConfirmVersions; `notFound` (404 for an existing package) → PostReleaseWaiting; `publishFailed` (another failure) → RerunPublish the first time, PostReleaseWaiting the second; `expired` (60 minutes) → PostReleaseWaiting (q4) |
| RerunPublish | agent work or code | session | "Re-run only the failed jobs, and file the flake"; never for a 404 (q4) | `rerun` → WaitForPublish |
| ConfirmVersions | code or agent work, repeated on a timer | session | "Confirm the new versions with `npm view`. A green job is not proof that npm serves the versions." | `served` → end `released`; `notServed` (still missing after a few minutes of checks; never reported as released) → PostReleaseWaiting (q4) |
| PostReleaseWaiting | agent work | session | First publish: "Comment `Waiting on human: first publish of <package>` with the repository's own steps". 404: "Comment the `npm trust github …` commands and 're-run the failed publish job'. No code change is needed." Lower layer unreleased: the release it waits with (q1). Other causes: the exact steps. | `posted` → end `waitingOnHuman` |

### HandOff (inside the run)

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| CheckpointRootTicket | agent work | session | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines"; also decides whether a note is needed | `noteNeeded` → WriteNote; `noNote` → MarkRootTicket. With no root ticket it comments nothing and only decides on the note (q5) |
| WriteNote | agent work | session | "only when the issues can't hold what is left"; "commit it in the session's root pull request"; the four contents; "comment one line on the root ticket linking the note" (when there is one) | `noteWritten` → MarkRootTicket |
| MarkRootTicket | agent work (reads the list and the ticket's type) | session | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `marked` → ReportToHuman (an empty list, or no root ticket, marks nothing: q5) |
| ReportToHuman | agent work | session | "report the same to the human, leading with what is blocked on them". Always carries the table and the numbered list (q5) | `done`, `waitingOnHuman` or `nothingToDo`, by the list and the lanes plan → the run's ends |

The report is an output shown to the human; the source asks for no answer to it, so it is not a form.

## Ends

**Issue**: "Each one ends **merged and closed**, or **waiting on human** with the exact steps the human must take."

- `merged`: pull request merged "with its record posted", issue closed.
- `waitingOnHuman`: any pull request is left open; the issue carries its own comment with the reason and exact steps. This includes an issue with no green pull request, one that builds on it (q7), and the unstarted rest of a stopped lane (q3).

**Run**:

- `done`: no line waits on the human. Every issue in a lane is merged and closed; every repository with something to release has versions served by npm; the root ticket (when given) has its `Progress:` comment; the report is given.
- `waitingOnHuman`: the numbered list is not empty. Every issue and release has ended one way or the other; each waiting item has its comment and exact steps; the root ticket (when given) is labelled, or commented for a Wayfinder ticket; the report leads with the list. The human's steps are `out of run`.
- `nothingToDo` (G3): every issue was set aside and nothing waits on the human; the report names each reason.
- `failed` (engine): an agent failed. `childFailed`: a lane, gate or release child failed. `timedOut`: only if the library puts time limits on states. One failed lane should not discard the results of the others.

**Lane**: `finished`, `stopped`. **Gate**: `merge`, `waitingOnHuman`. **Release**: `released`, `nothingToRelease`, `waitingOnHuman`.

## Loops

| Loop | Bound |
| --- | --- |
| Issues of a lane (NextIssue … LandPullRequest or PostWaiting) | the number of issues; each is taken once |
| Batches of a lane | issues ÷ 7, rounded up |
| Gate: review → critical fix → review | "at most three passes", the first review included: one review and at most two re-verifications (q2); then the pull request stays open and the end is `waitingOnHuman` |
| Reproduction asked of the reviewer | counts as a pass of the same three (G9) |
| `headMoved` → Gate | counts as a pass of the same three (G10) |
| AskBranchName until usable | the human ends it, by a usable name or by declining; also ended 60 minutes after all other lanes have finished without an answer (q3, G8) |
| A lane blocked again on its new branch | asked again; bounded by the issues left |
| Publish job re-run | once, for a failure other than a 404 (q4) |
| `npm view` until served | a few minutes: every 30 seconds for 5 minutes (q4, G7) |
| Releases by layer | the number of repositories |

## Waits

| Wait | Duration |
| --- | --- |
| CI on a pull request's head ("once CI on that head is green"; "a background bash until-loop on the check runs … with a long timeout") | No figure in the source. Inside the lane's agent work; reading: the same 60 minutes. |
| `publish` job on the merge commit ("or the publish job, with a long timeout") | No figure in the source; 60 minutes, then `expired` (q4) |
| npm serving the versions after a green job | 5 minutes, then `notServed` (q4, G7) |
| Human's branch name | No deadline while other lanes go on; given up 60 minutes after every other lane has finished without an answer (q3, G8) |
| Human's first publish, trusted publisher | Not waited for: the run hands off |

## Answers

The owner answered all seven questions; each answer came marked as an assumption (`assume`), and none fell back to the recommended one.

- **q1** (owner): Only releases follow the layer order, lower layers first; lanes work and merge issue pull requests in parallel ("merge" in "merge and release first" means the version pull requests). A lower layer waiting on a human holds back only a change that needs its unreleased version. Decides: RunLanes, ReleaseRepositories, CheckLowerLayers.
- **q2** (owner): The first review counts: three reviews in all, at most two of them re-verifications. A critical finding still open after the third leaves the pull request open and the issue waiting on human. Decides: JudgeFindings, the gate's loop.
- **q3** (owner): No deadline while the other lanes go on. On a decline, or no answer when everything else is finished, the rest of the lane is not started and is listed as waiting on human, with the step: give a branch name, or settle the open pull request. Decides: AskBranchName, SetRestAside.
- **q4** (owner): 60 minutes. A failure other than a 404 is re-run once, failed job only; a second failure or a late job is waiting on human. Green but not served: check again for a few minutes, then waiting on human, never `released`. A 404 is not re-run by the session. Decides: WaitForPublish, RerunPublish, ConfirmVersions.
- **q5** (owner): With no root ticket, its comments and label are skipped and none is created. The report carries the table and the numbered list; each blocked issue still gets its own comment; a note is written only "when the issues can't hold what is left". Decides: CheckpointRootTicket, WriteNote, MarkRootTicket, ReportToHuman, SetRestAside.
- **q6** (owner): A stopped lane's repository is still released if something merged and it has a version pull request; otherwise there is nothing to release. The gate and the brand-new-package exception still apply. Decides: FindVersionPullRequest, CheckFirstPublish.
- **q7** (owner): An issue with no green pull request is waiting on human with the reason and exact steps, after re-running only the failed jobs to rule out a flake. The lane goes on, asking for a branch name first if a pull request was left open. A later issue that builds on it waits with it. Decides: FixIssue, PostWaiting, CheckBranch, NextIssue.

## Gaps

- **G3. Every issue set aside.** The source names no end for it. Reading: `nothingToDo`, through the hand-off so the reasons reach the human. Set-aside issues are reported, not claimed and not waiting on human.
- **G4. A repository that cannot be attached, cloned or registered.** Not said. Reading: its issues are waiting on human with the access needed as the step; the others go on. The run then ends `waitingOnHuman`, also when no repository could be prepared.
- **G7. "A few minutes" for npm.** The owner's answer to q4 gives no figure. Reading: 5 minutes, checked every 30 seconds.
- **G8. "When everything else is finished" (q3).** Releases run after the lanes, so the reading is: every other lane has ended, or is itself only waiting for a branch name. Taken literally, a run with a single lane would give up at once and the question would be pointless; so the form then stays open for a last 60 minutes (assumed, a parameter; name it in `RESULT.md`) before `unanswered`. It is an exit of the story, not the engine's `timedOut`.
- **G9. A test that is no evidence.** "Ask the reviewer to reproduce the fix" against "one fresh reviewer" per pass. Reading: another review pass with that request, on the same head, counted in the three. At pass 3 without evidence, waiting on human.
- **G10. Head moved before the merge.** Implied by `expectedHeadSha`, not routed. Reading: back to the gate as a further pass; with none left, waiting on human. The SHA expected after "merge after a fix" is the fixed head once its CI is green.
- **G12. "about seven issues".** Reading: more than 7 is split, at most 7 per batch.
- **G13. Merging the version pull request.** "the lane … merges" (step 4) against "**You** merge it" (step 5). The more specific wins: the session merges it. Likewise "Leave the version pull request … open" wins over "merge it" for a brand-new package, even when the pull request also carries existing packages. The gate still runs first ("Run the gate on it … Then").
- **G14. Briefs and process documents.** `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` and the four documents are referred to, not quoted. Reading: they are files at a path parameter, read by the agents; the severity rubric's classes b to e come from there.
- **G15. When issues are claimed.** "the session claims each issue" gives no moment. Reading: in CollectIssues, for each issue placed in a lane.
- **G16. The note's link.** "comment one line on the root ticket linking the note" applies only when a note was written.
- **G17. Who files new issues.** Problems "found by a lane or a reviewer, become new issues"; reviewers "return their findings as text". Reading: the lane files its own; the session files the reviewer's while judging. All reach the hand-off list. "They never ride along in an unrelated pull request."

Rules applying at any time, carried in the agents' prompts rather than as states:

- "Re-run only the failed jobs, and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue." (lane; session for the publish job)
- "give each its own ports (port 0)"; "reviewers work in their own scratch clones, never in a lane's checkout"; "stop only processes you started yourself, never by name". (lane, reviewer)

Out of scope (they serve only the source's own runtime):

- "Pollers in the foreground hit the 10-minute limit" and "using a background until-loop": the engine's waits replace them.
- "subagents return their findings as text in their final message", "in the background", "lanes have no Agent tool": how the source's runtime launches agents; the engine passes declared outputs. The role split they explain is kept.
- "into the scratchpad": the brief is a file of the run.
- "disable-model-invocation: true": a setting of the skill's loader.
- "This skill repeats none of them": a remark about the text.
