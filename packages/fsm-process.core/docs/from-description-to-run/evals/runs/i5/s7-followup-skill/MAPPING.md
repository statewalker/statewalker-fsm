# MAPPING — Follow-up skill → FSM process library

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill, "followup").
Library: four processes, children are siblings in `processes/`:

- `Followup` (root): the session — collect, prepare, start the lanes, hand off.
- `Lane` (child of Followup, one per repository, all at once): the issues of one repository in sequence, then its release.
- `Issue` (child of Lane, one per issue, in sequence): claim, fix, gate, merge, or Waiting on human.
- `Gate` (child of Issue and of Lane's release): the merge gate on one pull request (review, judge, fix, re-verify).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 0 | "Read those four before step 1." (`docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`) | parameter `workspace` (documents not given: start parameter); read by `Followup/Collect` and named in every agent prompt | outside resource |
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references." | `Followup/Scope` (form `scope`) | a person's step |
| 1a | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | `Followup/Collect` | agent work |
| 1b | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | `Followup/Collect` (output `lanes`, in order) | agent work |
| 1c | "bugs before features; an issue that another one builds on before that other one; by issue number." | order of `Followup/Collect`'s work (output `lanes[].issues`, in order) | order |
| 1d | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Followup/Collect` outcome (`lanes`, `setAside`) | agent work |
| 1e | (a root ticket or reference that names nothing usable) | `Followup/Collect` → `notFound` → `Followup/Scope` | loop (asked until given) |
| 2a | "In the cloud, attach it with `add_repo` and `access: "push"`, clone it, and register it." | `Followup/Prepare` (clone from `remotes` into `workspace/checkouts/<repo>`) | agent work |
| 2b | "List its deferred bugs." | `Followup/Prepare` (output `repos[].deferredBugs`) | agent work |
| 2c | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`" | `Followup/Prepare` (output `repos[].release`) | agent work |
| 2d | "Lanes get one branch name per repository: the session branch." | parameter `branch` → `Lane` parameter `branch` | data |
| 2e | "A lane restarts that branch from `origin/main` only after its previous pull request has merged … `--force-with-lease` … merges the previous pull request's squashed head instead" | order of `Issue/Work`'s work (input `previousMerged`) | order |
| 2f | "A pull request left open blocks the branch … The lane then stops for that repository and hands back." | `Lane/Blocked` | decision |
| 2g | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Lane/AskBranch` (form `branch`; declined: the lane stops) | a person's step |
| 3a | "Write the lane brief from LANE-BRIEF.md into the scratchpad." | parameter `workspace` (`LANE-BRIEF.md`, not given: start parameter); every lane prompt names it | outside resource |
| 3b | "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` (spawns `Lane` per repository) | per-item work, parallel |
| 3c | "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all." | out of scope (runtime of the source: a context window; each issue is its own `Issue` instance here) | out of scope |
| 3d | "Done when every lane is running and none of their issues overlap." | `Followup/Lanes` (one spawn per lane, issues from `Collect`, each in one lane) | (engine) join |
| L | (lane works its issues "strictly in sequence") | `Lane/Next` (decision: next issue or release), `Lane/RunIssue` (spawns one `Issue`, joins) | per-item work, sequential loop |
| 4a | lane work: claim (issue-tracker.md), tests first (prevention.md), fix, pull request | `Issue/Work` | agent work |
| 4b | "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Issue/Work` outputs `pr`, `headSha` | agent work |
| 4c | "Launch one fresh reviewer … with REVIEWER-BRIEF.md. Name the risk … ask the reviewer to try to break it" | `Gate/Review` (input `risk`) | agent work |
| 4d | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Gate/Review` on a later pass (inputs `pass`, `lastReviewedSha`, `review.md`) | agent work |
| 4e | "Judge every finding yourself, by the rubric" (class d; production path; fail-open upgrade) | `Gate/Judge` | agent work (decision) |
| 4f | "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision." | `Gate/Judge` output `verdict.md`, `decision` | agent work |
| 4g | "The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Gate/Route` (decision) | decision |
| 4h | "Ask the reviewer to reproduce the fix through the shipped dependencies." | `Gate/Judge` decision `reverify` → `Gate/Route` `again` → `Gate/Review` | loop |
| 4i | (the lane makes the fix the verdict names) | `Gate/Fix`, then `Gate/AfterFix` (decision: merge or re-verify) | agent work, decision |
| 4j | "or when a critical finding is still open after three passes" | `Gate/Route` → `limit` | decision (bound) |
| 4k | (the gate's result goes back to the issue) | `Gate/Record` (code: verdict to shared `gate/<key>.json`), read by `Issue/ReadGate` and `Lane/Release/ReadReleaseGate` | (engine) publish |
| 4l | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Issue/Merge`, then `Lane/Next` | agent work |
| 4m | "left open with `Waiting on human` on its issue" | `Issue/Waiting` | agent work (outside action: comment) |
| 4n | (the issue's result goes back to the lane) | `Issue/Done` (code: result to shared `issues/<key>.json`) | (engine) publish |
| 5a | "A lane's last step hands back its repository's version pull request ("version packages")." | `Lane/Release/VersionPr` | agent work |
| 5b | "Run the gate on it like any other pull request." | `Lane/Release/ReleaseGate` (spawns `Gate`) | per-item work |
| 5c | "A brand-new package: … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `Lane/Release/NewPackage` (decision) → `Lane/Release/HoldRelease` | decision, agent work |
| 5d | "You merge it, then wait for the `publish` job on the merge commit, using a background until-loop." | `Lane/Release/Publish` | agent work (wait inside the agent) |
| 5e | "Confirm the new versions with `npm view`. A green job is not proof" | `Lane/Release/Publish` (output `publish`, `versions`) | agent work |
| 5f | "A 404 for a package that already exists … Comment the `npm trust github …` commands and "re-run the failed publish job"." | `Lane/Release/Publish` → `trustMissing` → `Lane/Release/HoldRelease` | agent work |
| 5g | (the lane's result goes back to the session) | `Lane/Report` (code: shared `lanes/<repo>.json`) | (engine) publish |
| 6a | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Handoff` | agent work |
| 6b | "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left … commit it in the session's root pull request." | `Followup/Handoff` (output `notePath`, optional) | agent work (its own decision) |
| 6c | note holds "a table of issue → pull request → release" | `Followup/Gather` → `progress.json` (rows from shared `lanes/*.json`) → `Handoff` | data |
| 6d | note holds "the gate findings that were fixed before merging" | `Gate/Judge` `verdict.md` → `Gate/Record` shared `gate/<key>.json` → `Issue/ReadGate` → `Issue/Done` `issues/<key>.json` (`fixedFindings`) → `Lane/Report` → `Gather` | data |
| 6e | note holds "every issue filed along the way" | `Issue/Work` output `filedIssues` → `Issue/Done` → `Lane/Report` → `Gather` | data |
| 6f | note holds "the numbered Waiting on human list" | `Issue/Waiting` `waitingSteps`, `Lane/Release/HoldRelease` `holdComment`, `Lane/AskBranch` declined → `Lane/Report` → `Gather` → `Handoff` | data |
| 6g | "comment one line on the root ticket linking the note" | `Followup/Handoff` | agent work |
| 6h | "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead" | `Followup/Handoff` | agent work (its own decision) |
| 6i | "report the same to the human, leading with what is blocked on them." | `Followup/Handoff` output file `report.md` | output |
| A1 | "CI flakes. Re-run only the failed jobs, and file the flake … never retry inside a test or push an empty commit." | order of `Issue/Work` and `Gate/Fix` (filed flakes in `filedIssues`) | order |
| A2 | "Problems outside an issue's scope … become new issues in the project's own tracker, after a duplicate check." | order of `Issue/Work` (`filedIssues`), `Gate/Review` reports them | order |
| A3 | "Shared container … own ports, scratch clones, stop only processes you started, return findings as text" | order of every agent prompt (`Gate/Review`: its own scratch clone) | order |
| A4 | "Waiting. Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | out of scope (runtime of the source: a tool's limits); the wait is inside `Issue/Work`, `Gate/Fix`, `Lane/Release/Publish` | out of scope |
| — | "Two leading words … A lane … The gate …" | definitions, no work | — |

Engine rows: `Followup/Gather` (engine, serves 6c–6f: the lanes' results are in shared data), `Lane/Report`, `Issue/Done`, `Gate/Record` (engine publish steps, 3d/4k/4n/5g), `Lane/Release` composite (groups 5a–5f), `Gate/AfterFix` (engine, 4g: after a fix, merge or re-verify by the verdict).

## Ends

Root `Followup`:
- `handedOff` — the hand-off is written (all merged, or some Waiting on human).
- `cancelled` — the human declines the `scope` form.
- `failed` — `Collect`, `Prepare` or `Handoff` cannot be done (a repository cannot be cloned).

`Lane` (always ends `handedBack`, its status in shared `lanes/<repo>.json`): released, held (first publish / trust / gate on the version PR / release failed), nothing to release, stopped (no new branch name). A lane whose issue fails ends `childFailed`; `Followup/Lanes` routes it to `Gather` (the hand-off still runs, the lane reported as failed).

`Issue`: `merged` or `waitingOnHuman` (source: "Each one ends merged and closed, or waiting on human"); a failed `Waiting` comment fails the issue.

`Gate`: `pass` (merge) or `hold` (Waiting on human: Judge's decision, three passes, or a gate agent failed).

## Loops

1. `Scope` ← `Collect:notFound` (asked until a usable root ticket / reference list is given; declined: `cancelled`).
2. `Lane/Next` → `Lane/RunIssue` → `Lane/Next` (one issue after the other).
3. `Lane/AskBranch` → `Lane/Next` (another branch after a pull request was left open).
4. `Gate/Review` ← `Gate/AfterFix:again` (re-verify after a critical fix), ← `Gate/Route:again` (reproduce through the shipped dependencies); bounded: three passes (`Gate/Route:limit`).

## Declined forms

- `scope` → `cancelled` (source silent; nothing to do without issues).
- `branch` (another branch name) → the lane stops for that repository (source: "The lane then stops for that repository and hands back").

## Outside resources

| Resource | Parameter | Fake (`fixtures/`) |
|---|---|---|
| The procedure documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `docs/process/handoffs.md`) and `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | `workspace` | `fixtures/workspace/` (short versions written for this test) |
| The issue tracker (issues, comments, labels, claims, pull requests) | `tracker` | `fixtures/tracker/<owner>/<repo>/<n>.json`, written by `setup.sh` from `processes/Followup/scripted/tracker.json` |
| The GitHub repositories (clone, push, PRs, CI, publish job) | `remotes` | `fixtures/remotes/<owner>-<repo>/` git repositories with `PUBLISHING.md`, built by `setup.sh` |
| npm (`npm view`, trusted publishers) | none: read by `Publish` from the repository's `PUBLISHING.md` in the fake | `PUBLISHING.md` lines (`trusted-publisher: no`) |
| The session branch | `branch` | `claude/followup` fallback in code |

Outside actions (comment, label, merge, close, claim) are agent work on `tracker` / `remotes` (patterns.md, "Outside systems").

## Goals

`Followup` outcome: "Every follow-up issue is merged and closed, or waiting on human with exact steps; the root ticket holds a Progress checkpoint and the human has the report."
- Every issue sits in one ordered lane or is set aside → `Collect`.
- Each repository is cloned with its deferred bugs and release mechanics → `Prepare`.
- Each lane's issues are merged and closed or Waiting on human, its release done or held → `Lanes` (spawns `Lane`).
- The lanes' results are in one table → `Gather`.
- Root ticket checkpoint, note (when needed), label/comment, report → `Handoff`.
- The scope is given → `Scope`.

`Lane` outcome: "Each issue of the repository is merged or waiting on human, in order, and the release is done or held; the result is in shared `lanes/<repo>.json`."
- next issue chosen in order → `Next`; each issue run → `RunIssue`; open PR blocks the branch → `Blocked`; a new branch → `AskBranch`; release → `Release`; result → `Report`.

`Lane/Release` outcome: "The version pull request is merged and npm serves the new versions, or it is left open / failed with Waiting on human."
- version PR handed back → `VersionPr`; gated → `ReleaseGate` + `ReadReleaseGate`; brand-new package held → `NewPackage` + `HoldRelease`; merged, publish job waited, `npm view` confirmed → `Publish`; 404 commented → `HoldRelease`.

`Issue` outcome: "The issue is merged and closed with its gate record posted, or its PR is left open with Waiting on human on the issue; the result is in shared `issues/<key>.json`."
- claim/tests/fix/PR green → `Work`; gate → `GatePr` + `ReadGate`; record + merge + close → `Merge`; Waiting on human → `Waiting`; result → `Done`.

`Gate` outcome: "Every finding of the pull request is judged by the rubric and the PR is cleared to merge, or held for a human."
- review → `Review`; judgement and verdict → `Judge`; decision → `Route`; fixes → `Fix`; after fix → `AfterFix`; record → `Record`.
