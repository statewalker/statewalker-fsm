# Analysis: Follow-up

Source: an agent skill, `followup`: "Resolve a set of follow-up issues across projects, one by one: claim, fix, gate, merge, release, hand off."
Shape: one main run (the session), one child per repository lane, one reused child for the gate (used by issue pull requests and by the version pull request).

## Cast

| Role | Kind | What it does | Source |
| --- | --- | --- | --- |
| `human` | person | **Starts the run** by naming the issues; gives another branch name for a blocked lane; receives the report; **out of run**: does the `Waiting on human` steps (first publish, trusted publisher, re-run) | "Start from what the human names"; "Ask the human for another branch name"; "report the same to the human"; "a human must publish its first version" |
| `session` | agent (the source's "you") | Collects, orders and claims issues; prepares repositories; writes the brief; judges findings and sends verdicts; merges the version pull request; confirms npm; comments; hands off | "the session claims each issue"; "**Judge** every finding yourself"; "**You** merge it" |
| `lane` | agent, one per repository | Fixes its issues one after another, tests first; opens the pull request; hands back on green CI; applies the verdict; posts the record, merges, closes; hands back the version pull request | "A **lane** is one subagent working one repository's issues strictly in sequence" |
| `reviewer` | agent, a fresh one per pass | Tries to break the pull request; returns findings as text; judges nothing finally, merges nothing | "Launch **one fresh reviewer** in the background"; "ask the reviewer to try to break it" |
| `tracker` | outside system | Holds issues, claims, comments, labels, pull requests | "`docs/agents/issue-tracker.md` defines the claims" |
| `ci` | outside system | Runs checks on a head and the `publish` job on the merge commit | "once CI on that head is green"; "wait for the `publish` job on the merge commit" |
| `npm` | outside system | Serves published versions | "Confirm the new versions with `npm view`" |

`lane`, `reviewer` and `session` are separate actors in the source: "which **you** run for every pull request, because lanes have no Agent tool to launch a reviewer". Do not merge them.

## Data

| Value | Content | Written by | Read by |
| --- | --- | --- | --- |
| request (start parameter) | "a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" | human | CollectIssues, HandOff |
| lanes plan | per repository, in layer order: ordered issues; "every issue sits in exactly one ordered lane" | session (CollectIssues) | PrepareRepositories, StartLanes |
| set-aside list | issue + "a stated reason" | session (CollectIssues) | HandOff |
| repository facts | checkout, "deferred bugs", "release mechanics" ("the version pull request, the publish job, how a first publish works") | session (PrepareRepositories) | WriteLaneBrief, lanes, release |
| branch name | "one branch name per repository: the session branch"; replaced by the human's other name | session, then human | lane |
| lane brief | from `LANE-BRIEF.md`, "into the scratchpad" | session (WriteLaneBrief) | lane |
| lane prompt | "its repository, its checkout, its ordered issues and any per-issue notes: the risk to watch, or \"first publish needed\"" | session | lane |
| handback | "a repository, a pull request, a head SHA and a ticket" | lane | gate |
| risk | "Name the risk the change carries": identity and credentials, revocation, storage formats (class c), published APIs (class b), release path (class e), production deploys | session | reviewer |
| findings, per pass | text in the reviewer's final message | reviewer | session (JudgeFindings) |
| earlier records and last reviewed commit | "reviews only the fix diff since the last reviewed commit, with the earlier records attached" | session | reviewer on a later pass |
| pass count | "at most three passes"; every reviewer run on the pull request counts, a reproduction ask too | code | JudgeFindings route |
| needed lower changes | per issue and per version pull request: the lower-layer changes of this set it needs, if any | session (CollectIssues), corrected by the lane at handback | CheckLanding, CheckReleaseOrder |
| lane status, shared by the lanes | per repository: layer, issues merged or waiting, `asking` a branch name, release `released` / `nothingToRelease` / `waitingOnHuman` | code, as each lane moves | CheckLanding, CheckReleaseOrder, AskBranchName |
| verdict | "each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision" | session | lane |
| decision | merge, merge after a fix, re-verify, or Waiting on human | session | routes of the gate |
| issue result | issue, pull request, merged + closed or waiting on human + exact steps, findings fixed, issues filed | lane, session | HandOff |
| release result | versions confirmed, or the waiting reason and its commands | session | HandOff |
| handoff table, note, report | see HandOff | session | human, "the next session" |

## Outside

| Resource | What the process does with it |
| --- | --- |
| `docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md` | Read before collecting: "Read those four before step 1." They give landing order and release, the gate and rubric, tests first, claims |
| `docs/projects.md` | "Order the repositories by layer, using the project table" |
| `docs/process/handoffs.md` | Rule for "When to write a note" |
| `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | Templates of the two agents' briefs |
| Issue tracker (GitHub) | Read issues, comments and claims; claim; comment `Progress:` and `Waiting on human:`; label `ready-for-human`; close; file new issues after "a duplicate check" |
| Repositories | "attach it with `add_repo` and `access: \"push\"`, clone it, and register it"; branches; pull requests; merge with `expectedHeadSha`; `PUBLISHING.md` or `ci.yml` read |
| CI | Checks per head; `publish` job; "Re-run only the failed jobs" |
| npm | "Confirm the new versions with `npm view`" |
| Root ticket | Checkpoint, link to the note, label or comment |

All are parameters with a fake for the scripted paths; none is written to for real by a stand-in.

## States

### Main run (session)

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| NameIssues | person's step; may be only the start parameters | human | "Start from what the human names: a root ticket … or a list of `owner/repo#n` references" | `named` → CollectIssues; `declined` → end `cancelled` (only if modelled as a form; `(engine)`) |
| CollectIssues | agent work | session | "it is open; it has no live claim; it is not a duplicate"; "Group the issues by repository. Order the repositories by layer"; order within a repository: "bugs before features", then what another "builds on" first, then "by issue number"; "the session claims each issue". Checklist includes reading the four documents first | `collected` → PrepareRepositories; `nothingToDo` (every issue set aside) → HandOff (G9) |
| PrepareRepositories | agent work, "For each repository" | session | "attach it … clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `prepared` → StartLanes |
| StartLanes | agent work + code | session | "Write the lane brief … into the scratchpad"; "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes"; "Split a lane of more than about seven issues into sequential batches" | `briefed` → RunLanes. Lanes are not started in layer order; layer order governs landing only (q1) |
| RunLanes | parallel work per repository (child Lane) | lane | "Start one background lane per repository, all at once"; "none of their issues overlap" | `allLanesDone` (every lane finished, whatever its result) → HandOff |
| HandOff | agent work | session | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines"; note "only when the issues can't hold what is left"; "comment one line on the root ticket linking the note"; "label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment …" | `handedOff` → ReportToHuman |
| ReportToHuman | person is told; no answer is needed | session → human | "report the same to the human, leading with what is blocked on them" | nothing waiting → end `resolved`; something waiting → end `waitingOnHuman` |

HandOff order is fixed: checkpoint, then note (if needed, committed "in the session's root pull request"), then link, then label or comment. The note holds four things: the "table of issue → pull request → release", "the gate findings that were fixed before merging", "every issue filed along the way", "the numbered **Waiting on human** list". The same facts are in the checkpoint and report when no note is written. With a list and no root ticket (q7): none is created; the checkpoint, the ticket link and the `ready-for-human` label are skipped; each waiting issue carries its own `Waiting on human: …` comment; the report holds the table and the numbered list; a note is still written only "when the issues can't hold what is left", and is then linked from the report.

### Lane (child, one per repository; its issues strictly in sequence)

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| NextIssue | decision `(engine)`; also where a batch boundary falls | code | "strictly in sequence"; "starts its next issue"; "The last batch owns the release" | `issueLeft` → FixIssue; `noIssueLeft` → OpenVersionPullRequest |
| FixIssue | agent work + wait on CI, 60 min | lane | "requires tests first"; restarts the branch "from `origin/main` only after its previous pull request has **merged**"; `--force-with-lease`, or "merges the previous pull request's squashed head instead"; hands back "a repository, a pull request, a head SHA and a ticket, once CI on that head is green". A red CI caused by the change is fixed and pushed again; a suspected flake gets one re-run of the failed jobs | `handedBack` → GatePullRequest; `ciNotGreen` (the lane cannot get it green, or 60 min passed with CI pending) → MarkWaiting, with what was seen |
| GatePullRequest | child Gate | session, reviewer, lane | "Run the gate on every handback" | `mergeDecided` → CheckLanding; `waitingOnHuman` → MarkWaiting |
| CheckLanding | decision, waiting on the lane status | code | "lower layers merge and release first"; owner (q1): waits "only if it needs a lower-layer change that is not yet released" | `clear` (needs none, or all it needs are released) → MergePullRequest; `lowerBlocked` (a change it needs ended waiting on human) → MarkWaiting; otherwise it stays here |
| MergePullRequest | agent work | lane | "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `merged` → NextIssue |
| MarkWaiting | agent work | session | "left open with `Waiting on human` on its issue"; "with the exact steps the human must take" | issues left in the lane: `laneBlocked` → AskBranchName; none left: `lastIssueWaiting` → OpenVersionPullRequest |
| AskBranchName | person's step, no deadline | human | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request" | `branchGiven` → NextIssue (on the new branch); `blockerMerged` (the blocking pull request got merged meanwhile) → NextIssue (same branch, restarted from `origin/main`); `declined` → MarkUnstarted; `unanswered` (everything else is finished) → MarkUnstarted, and the question goes on the waiting list |
| MarkUnstarted | agent work or code | session | "The lane then stops for that repository"; owner (q2): unstarted issues are "reported as Waiting on human, naming the open pull request that blocks them" | `marked` → OpenVersionPullRequest |
| OpenVersionPullRequest | agent work + CI wait, 60 min | lane | "A lane's last step hands back its repository's version pull request (\"version packages\")" | `versionHandedBack` → GateVersion; `nothingToRelease` (no pull request of this lane merged, or no version pull request exists) → end of lane; `ciNotGreen` → CommentWaiting. Reached also when the lane stopped early (q3) |
| GateVersion | child Gate, the same one | session, reviewer, lane | "Run the gate on it like any other pull request" | `mergeDecided` → CheckFirstPublish; `waitingOnHuman` → CommentWaiting |
| CheckFirstPublish | decision | session | "**A brand-new package:** … Leave the version pull request that would release it open, because its publish would 404" | `brandNew` → CommentWaiting; `alreadyPublished` → CheckReleaseOrder |
| CheckReleaseOrder | decision, waiting on the lane status | code | "so lower layers merge and release first"; owner (q1): "Version pull requests are merged in layer order" | `clear` → MergeVersion; `lowerBlocked` (it needs a change of a lower repository that ended waiting on human) → CommentWaiting; otherwise it stays here |
| MergeVersion | agent work | session, **not the lane** | "**You** merge it" | `versionMerged` → AwaitPublish |
| AwaitPublish | wait on outside, 60 min | ci | "wait for the `publish` job on the merge commit" | `published` (job green) → ConfirmVersions; `notFound` (404, package exists) → CommentWaiting; `flaked` (looks like a flake, first time) → RerunPublish; `publishFailed` (any other failure, a second one, or 60 min passed) → CommentWaiting |
| RerunPublish | agent work | session | "Re-run only the failed jobs, and file the flake in the project's tracker" | `rerun` → AwaitPublish |
| ConfirmVersions | agent work or code, repeated for about 10 min | session | "Confirm the new versions with `npm view`. A green job is not proof" | `served` → end of lane, released; `notServed` (still missing after about 10 min of checks) → CommentWaiting; the repository does not count as released |
| CommentWaiting | agent work | session | brand-new: "Comment `Waiting on human: first publish of <package>` with the repository's own steps"; 404: "Comment the `npm trust github …` commands and \"re-run the failed publish job\". No code change is needed"; any other failure: a `Waiting on human` line naming "the job, the error and the step needed" (owner, q4) | `commented` → end of lane |

Landing order (q1), precisely:
- Fixing, CI and review run in parallel across lanes; only MergePullRequest and MergeVersion can be held.
- CheckReleaseOrder is `clear` when every lower-layer repository of the set is released, has nothing to release, or is blocked on a human (ended so, or `asking` for a branch name) **and** nothing this release needs is still unreleased. A lower repository that is only `asking` therefore does not hold a release that does not need it.
- A release or merge that needs a change of an `asking` lane waits for that lane. "Everything else is finished" (AskBranchName `unanswered`) means every other lane has ended, is itself asking, or is held only by an asking lane; without this reading the two would wait for each other. (Our reading, needed to make q1 and q2 hold together.)
- Repositories of the same layer do not wait for each other.
- A lower lane that failed, or ended without releasing a change someone needs, counts as blocked on a human, so no lane waits for a lane that is over. (Our reading.)

Facts to keep: a trusted-publisher 404 "holds back that package's dependents too", so the comment and hand-off name those dependents.

### Gate (child, one pull request)

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| ReviewPullRequest | agent work, a fresh agent each pass | reviewer | "Launch **one fresh reviewer**"; "Name the risk the change carries, and ask the reviewer to try to break it"; later pass: "reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `reviewed` → JudgeFindings |
| JudgeFindings | agent work ending in a decision | session | "**Judge** every finding yourself, by the rubric" (three rules below); "**Send the verdict** to the lane" | `merge` (nothing to fix) → end `mergeDecided`; `mergeAfterFix` → ApplyFix; `reverify` (critical, passes < 3) → ApplyFix; `reproduce` (the evidence skips the production path, passes < 3) → ReviewPullRequest, pass + 1; `waitingOnHuman` (critical open or fix still unproven at pass 3, or judged so) → end `waitingOnHuman` |
| ApplyFix | agent work + CI wait | lane | "merge after a fix, re-verify after a critical fix"; "cheap fail-open fixes ride along in the same pull request" | `fixed`: after `mergeAfterFix` → end `mergeDecided` (no new review); after `reverify` → ReviewPullRequest, pass + 1. `ciNotGreen` (cannot get CI green, or 60 min passed) → end `waitingOnHuman` |

Rules JudgeFindings must hold:
1. Newly granted authority is class d, "even when no data loss is shown".
2. A test without "the production path" is "not evidence for the fix. Ask the reviewer to reproduce the fix through the shipped dependencies": the `reproduce` route, which counts as a pass (q6).
3. A "below the gate" note "is upgraded to high when it fails open".

The decision and the pass bound are checked by code, not left to the agent's word: at pass 3 neither `reverify` nor `reproduce` is available.

### Rules applied along the way

| Rule | Source | Carried by |
| --- | --- | --- |
| CI flakes | "Re-run only the failed jobs, and file the flake in the project's tracker; never retry inside a test or push an empty commit"; on `main` skipping a deploy, "raise it on its issue" | FixIssue, ApplyFix, AwaitPublish prompts; filed issues go to the result |
| Problems outside scope | "become new issues in the project's own tracker, after a duplicate check. They never ride along in an unrelated pull request" | lane files its own; session files the reviewer's (in JudgeFindings) |
| Isolation | "give each its own ports (port 0)"; "reviewers work in their own scratch clones"; "stop only processes you started yourself"; "return their findings as text" | lane and reviewer prompts |

## Ends

Per issue (the source's own ends):
- **merged and closed**: pull request merged "with its record posted", issue closed.
- **waiting on human**: pull request "left open with `Waiting on human` on its issue", "with the exact steps the human must take".
- **set aside** "with a stated reason": never entered a lane.

Per repository: released (versions served by npm); waiting on human (first publish, trusted publisher, gate or CI on the version pull request, a needed lower layer blocked, failed, timed-out or unserved publish); nothing to release. A lane stopped early for want of a branch name still releases what merged, and lists its unstarted issues as waiting on human.

Whole run:
- `resolved`: every issue is merged and closed or set aside, every release is confirmed, the waiting list is empty, root ticket (when there is one) checkpointed, report delivered.
- `waitingOnHuman`: as above, but the numbered list is not empty; the ticket is labelled `ready-for-human` (or commented, for a Wayfinder ticket; neither without a root ticket); the human acts **out of run**.
- `cancelled` `(engine)`: only when naming the issues is a form and the human declines it.
- `failed`, `timedOut`, `childFailed`: engine failures; agents, children and timed waits exist, so they are routed. A failed lane must not lose the other lanes' results: they still reach HandOff.

## Loops

| Loop | Bound or who ends it |
| --- | --- |
| Review → judge → (fix or reproduce) → review | "at most three passes", every reviewer run counted; then Waiting on human |
| Issues in a lane | The lane's ordered list runs out, or the lane is blocked and no other branch is given (declined, or unanswered when all else is finished) |
| Lane batches | "more than about seven issues" split into sequential batches; "The last batch owns the release" |
| Ask for a branch name → rest of the lane → blocked again | Ends with the lane's issues: each round uses up one issue; the human ends it by declining, or it ends unanswered |
| Branch name repeated until usable `(engine)` | A name equal to the blocked branch or empty is asked again; the human ends it by declining |
| Flaky CI or publish re-run | One re-run of the failed jobs, the flake filed; then waiting on human |
| Red CI caused by the change: fix and push again | The lane, within the 60-minute wait of each head; it ends it by reporting `ciNotGreen` |
| `npm view` until served | About 10 minutes |

## Waits

| Wait | For | Duration |
| --- | --- | --- |
| CI on a head | "once CI on that head is green" | 60 minutes (owner, q5; the source: "a long timeout") |
| `publish` job | "using a background until-loop" | 60 minutes (owner, q5); a timeout is handled as a publish failure |
| npm registry | `npm view` shows the versions | about 10 minutes (owner, q4) |
| Lower layer | a needed change is released; the lower repositories' releases are settled | none of its own; ends when those lanes end or are blocked (q1) |
| Another branch name | the human | none; other lanes keep running; given up when everything else is finished (owner, q2) |
| All lanes | children | none; ends when every lane has ended |
| First publish, trusted publisher | the human | **not waited for**: out of run, listed at hand-off (G2) |

## Gaps

The gaps put to the owner (G1, G3, G4, G6, G7, G8, G10) are settled in `## Answers`; the numbers of the others are kept.

- **G2. Does the run wait for a human's npm step?** "re-run the failed publish job" and "first publish" are comments to a human. Reading: no; the run hands off and ends `waitingOnHuman`. Why: "Each one ends … **waiting on human** with the exact steps the human must take". Settled by the source.
- **G5. Nothing to release.** Not mentioned: no pull request merged, or the repository has no version pull request. Reading: skip the release and say "nothing to release" in the table. Follows from there being no version pull request to gate; not asked.
- **G9. Every issue set aside.** Not mentioned. Reading: skip the lanes, go to HandOff, report the reasons, end `resolved`. Why: step 1 counts a set-aside issue as done.
- **G11. Who merges.** "the lane … merges with `expectedHeadSha`" and "**You** merge it". Reading: the lane merges issue pull requests, the session merges the version pull request. The second is the more specific, for releases.
- **G12. Merge with no findings.** Decisions named are "merge after a fix, re-verify after a critical fix …, or Waiting on human". Reading: a clean review merges directly. A fix that is not critical is not re-reviewed; CI must be green on the new head, which becomes the `expectedHeadSha`.
- **G13. Brand-new package: gate it or not?** "Run the gate on it like any other pull request. Then: …" puts the gate first. Reading: gate, then leave it open.
- **G14. When issues are claimed.** "the session claims each issue" has no step. Reading: in CollectIssues, right after the no-live-claim check, for the issues put in a lane; set-aside issues are not claimed. No route changes.
- **G15. A repository that cannot be attached.** Not mentioned. Reading: its issues are set aside with that reason and the other lanes go on; if none is left, PrepareRepositories also has `nothingToDo` → HandOff.
- **G16. "About seven".** Reading: more than seven splits, into batches of at most seven.
- **G17. "one by one" (description) against one lane per repository at once.** Reading: one by one within a repository; steps 2 and 3 are more specific.

Out of scope (only the source's own runtime):
- "disable-model-invocation: true": how the skill is invoked.
- "Pollers in the foreground hit the 10-minute limit" and "background bash until-loop": how its shell waits; the engine's waits replace it, the wait itself stays.
- "In the cloud": where the session runs; attaching, cloning and registering stay in scope.
- "because lanes have no Agent tool to launch a reviewer": the reason, not a step; the split of roles it explains is kept.
- "so one agent's context does not have to hold them all": the reason for batching; the batching rule stays.
- "This skill repeats none of them": about the text itself.

## Answers

- **q1** (owner): all lanes start at once and work, CI and review run in parallel. A higher-layer pull request waits to merge only if it needs a lower-layer change not yet released. Version pull requests merge in layer order. If a lower layer is blocked on a human, those that do not need its change go ahead; those that do become Waiting on human. Decides StartLanes, CheckLanding, CheckReleaseOrder.
- **q2** (owner): on a decline the lane stops and its unstarted issues are Waiting on human, naming the blocking pull request. No deadline; other lanes keep running; still unanswered when everything else is finished, the question goes on the waiting list. If the blocking pull request is merged meanwhile, the lane continues on the same branch. Decides AskBranchName, MarkUnstarted.
- **q3** (owner): release whenever at least one of the repository's pull requests merged, also when the lane stopped early (the branch-name question is settled first); nothing merged, nothing to release. A brand-new package's version pull request still stays open. Decides MarkUnstarted → OpenVersionPullRequest, CheckFirstPublish.
- **q4** (owner): a publish failure that looks like a flake is re-run once and filed; any other, or a second, is a Waiting on human line naming the job, the error and the step. Job green but versions missing: check for about 10 minutes, then Waiting on human, not released. Decides AwaitPublish, RerunPublish, ConfirmVersions, CommentWaiting.
- **q5** (owner): 60 minutes per wait, one re-run for a suspected flake. A red CI caused by the change is fixed by the lane. No green CI, or time out: pull request left open, issue Waiting on human, branch blocked. A publish timeout is a publish failure. Decides FixIssue, ApplyFix, OpenVersionPullRequest, AwaitPublish.
- **q6** (owner): every further reviewer run counts as one of the three passes; a fix still unproven after the third leaves the pull request open as Waiting on human. Decides JudgeFindings `reproduce` and the pass bound.
- **q7** (owner): no root ticket is created; each waiting issue carries its own comment, the report holds the table and the numbered list, the label is skipped; a note is written only when the issues cannot hold what is left, linked from the report. Decides HandOff, ReportToHuman.
