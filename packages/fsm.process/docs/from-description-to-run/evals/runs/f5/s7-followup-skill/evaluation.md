# Evaluation: s7-followup-skill, f5 (Formalize3)

Total **21 / 24**. C9: **fail**. Everything was rerun on fresh copies `a` and `b`, one after the other, with a frozen copy of the skill's scripts.

The process covers the source closely, and every generated path passes. Three things hold it back: a generated prompt line makes a stuck lane lose its open pull request, the path checks miss wrong data, and the fakes contradict themselves.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: Followup, Lane`, exit 0, no warning. `cli build --home <tmp>`: exit 0. (`check.sh` prints one `NO CASE` line from its own rules layer; it is not a validator warning.) |
| C2 | 3 | 59 of 59 scripted paths PASS on both copies. Every expected end and test is covered (table below). |
| C3 | 2 | Stages, decisions, people, waits and lanes are all there, and nothing is invented. Gaps: a stuck issue's open pull request is lost, so the lane reuses a blocked branch (finding 1); a failed `Checkpoint` or `DraftNote` skips the `ready-for-human` label and says so nowhere (finding 4); the gate runs in the lane, and `MAPPING.md` does not give that as a departure (finding 8). |
| C4 | 2 | The primitives and tiers fit. Two faults: step 6 has no composite, because the compiler dissolved `HandOff`, so its four agents miss that context (finding 5); and `KeepWaiting` drops the exact steps held in `blockNote` (finding 6). |
| C5 | 2 | Outcomes are mostly checkable, and events name one fact. `FindVersionPr`'s outcome names the wrong cells: "pr and headSha hold the version pull request" (`Lane/process.fsm.json:2874`), but it writes `versionPr` and `versionSha`. `MarkRestFailed` and `MarkRestCheckFailed` have no goal ("MarkRest is known to have ended with failed"). `LeaveWaiting`'s outcome is false when the human gives no branch. |
| C6 | 3 | No hand-written triggers: CEL tables. The spawn key is fixed (`lane-<repo>-v<visit>`). The gate allows 3 reviews, each agent step 3 calls, and `remaining` shrinks on every way out of an issue. The only TypeScript is the stand-in player. |
| C7 | 3 | The 59 traces (route, visits, children, vars, forms, files) and 1,019 `.md` files are the same in `a` and `b` once ids, times and folder names are masked. |
| C8 | 3 | `logs/metrics.json`: 2 `Compile`, 1 `Check`, no `Fix`, no dead end. 1157 s machine time, 2 agent calls, $3.953, 1 question round (6 answers). The writer's own `kit/check.mjs` runs are not logged, so they are not counted. |
| C9 | fail | See "Real agent". |

### Expected tests

| Expected | Path |
| --- | --- |
| two lanes at once | `as-given` (`children: {"Lane": 2}`; `root.1` and `root.2` start 1 ms apart) |
| two issues in sequence in a lane | `as-given` (`root.2`: the second `FixIssue` starts after the first `merged`) |
| critical finding fixed and re-verified | `lane-judge-reverify-asked-twice` |
| three-pass limit | `lane-judge-critical-still-open-elsewhere` (3 `Review`, 2 `ApplyFixes`, then `MarkWaiting`) |
| brand-new package | `lane-route-release-first-publish-needed-elsewhere` |
| 404, versions not served | `lane-confirm-publish-trust-missing-elsewhere`, `…-not-served-elsewhere` |
| all merged and released | `lane-confirm-publish-revise` (core released; the app lane has no release) |
| some issues waiting, other lanes go on | `lane-judge-critical-still-open-elsewhere` |
| nothing to do | `nothing-to-do` |

No path releases in both lanes, and in `as-given` and `resolved` neither lane releases. `check.sh` lists 29 pairs no path takes: `RunLanes:childFailed`, and in `Lane` most agent failures, `KeepWaiting` and `KeepRelease`.

## Hierarchy and context (C4)

- `CollectIssues`, `Gate`, `LeaveWaiting`, `ReleaseGate` and `ReleaseRepository` are real phases, each with a description, an outcome and outputs its leaves write.
- `HandOff` was in the model with a good outcome (`model.json:753`). The compiler removed it: "it shares 2 cell(s) inside while 6 cross it" (`logs/findings.json`).
- Results come back through shared files that `Gather` reads. A lane that stopped gets a line of its own there.

From the prompt of `Lane › Gate › Review`, second pass (`agent.Review.2.json`, path `lane-judge-reverify-asked-twice`):

> ## Where this state sits
> - Part of the process Followup — Resolve a set of follow-up issues across projects: collect, claim, fix, gate, merge, release and hand off. […]
> - Started by its state Followup › RunLanes — Run one lane per repository, all at once. […]
> - Process Lane — Work one repository's issues strictly in sequence through the gate, then release the repository. […]
> - Inside Lane › Gate — Run the merge gate on the pull request: review, judge, fix, and verify critical fixes again. Expected outcome: decision holds the gate's decision and verdict.md its record; every fix it asks for is on headSha.

The context comes from the ancestors, not from copied text. The second pass also gets the last reviewed commit and the earlier verdict, as the source asks.

## Tiers

| State | Tier / effort | Fit |
| --- | --- | --- |
| `Claim`, `Checkpoint`, `FlagTicket`, `MarkRest` | small / low | fits |
| `MergeIssue` | small / medium | fits |
| `Collect`, `Prepare`, `BriefLanes`, `DraftNote` | normal / medium | fits |
| `PublishNote` | normal / medium | a little high for a copy and a commit |
| `MarkWaiting`, `FindVersionPr`, `MergeRelease`, `ConfirmPublish`, `CommentRelease` | normal / medium | fits |
| `FixIssue`, `Review`, `Judge`, `ApplyFixes`, `ReviewRelease`, `JudgeRelease`, `FixRelease` | big / high | fits |

Every agent state has both values, and none names a vendor's model.

## Do the path checks tell anything?

Routes and visit counts separate the paths. There is one `AMBIGUOUS` line: `resolved` also passes on `lane-after-fix-fix-suffices-twice`. Data is another matter. I made one change at a time in a copy and ran five relevant paths, with the rule and route layers on:

| Change | Caught? |
| --- | --- |
| the new branch the human gives is ignored | **no, 5 of 5 PASS** |
| the re-verification gets neither the earlier verdict nor the last reviewed commit | **no, 5 of 5 PASS** |
| `MarkWaiting` gets neither `blockNote` nor `gateNote`, so it cannot know the steps | **no, 5 of 5 PASS** |
| a missing trusted publisher is recorded as `notServed` | **no, 5 of 5 PASS** |
| a brand-new package is recorded as `none` | **no, 5 of 5 PASS** |
| the lanes start with a wrong branch | yes, 1 path (the form's text) |

`check.sh` flags 27 such crossings as `NEEDED … no path checks it`, and the compiler files them as notes.

Two examples show why. Every release that waits posts one stand-in line that fits all cases: "first publish of @acme/new by its PUBLISHING.md; for a package npm has, run npm trust github @acme/core …". And the app lane hands back `acme/core#21` on every scripted path, so the report shows `| acme/app#7 | acme/core#21 |`. The rule accepts it, although its own message asks for a pull request "in this lane's repository" (`Lane/process.fsm.json:1023-1024`).

## Real agent

Two runs, both `FAIL real-as-given (expected resolved, got waitingOnHuman)`. The path checks nothing beyond its end.

**Run 1, the scored one, as `check.sh` runs it (50 s).** `inspect --history`: `Collect:collected` → `Claim:failed` → `ReportStopped:waitingOnHuman`. The fake `gh` answered "unknown command" to `gh api` and `gh --version`. The `Claim` agent concluded that the fake "is shadowing" the real tool and called `/usr/local/bin/gh` itself. It tried to post "Claimed: claude/followup" on `acme/core#12`, `acme/app#7` and `acme/app#9` **on GitHub**. All three calls failed with HTTP 403, so nothing was posted. It then rightly refused to return `claimed`. `report.md` says only that the run stopped before any lane started.

**Run 2, a diagnosis (612 s, 29 agent calls).** I took the real `gh` off the PATH, unset its tokens and pointed it at an invalid host. No agent called the real `gh`. The process itself worked:

- Both lanes ran at once. Three issues were fixed, reviewed, judged, merged and closed, two of them in sequence in the app lane.
- `verdict.md`, `release-verdict.md`, `lane-brief.md` and `report.md` meet their outcomes. The handoff note was committed, and the root ticket was checkpointed and labelled.
- Both releases stopped at the gate: `root.1` `JudgeRelease:releaseFixesAsked` → `FixRelease:releaseFixStuck`, and `root.2` `JudgeRelease:releaseHumanNeeded`.

The fakes caused the stop. The app verdict says: "`main` on the git remote has neither fix", "The head cannot be fetched from the git remote", and `npm view` "gives the same answer for `name`, `versions`, `time` …, so it proves nothing either way". Given those facts, stopping was right.

One small fault showed: `report.md` lists `acme/core#30` twice under "Filed issues" (finding 11).

## What the model could not express

Declared departures:

- **Batches of about seven issues**: not needed, since each issue has agent calls of its own.
- **Lower layers merge and release first**: children that run in parallel cannot wait for each other in the chart. The wait is a sentence in the `FixIssue` and `MergeRelease` prompts, so an agent waits inside its call.

Not declared, or missing from the library:

- **The gate runs in the lane.** The source puts it in the parent session.
- **Waiting for an outside system** (CI, the publish job, npm). There is no step that polls until something is true, so an agent call stays open for the whole wait.
- **Which step failed, and why.** `failed` and `checkFailed` carry no text to later steps, so `report.md` cannot say what stopped.

## Findings

1. **skill (compiler), high: a stuck lane loses its open pull request.** The brief of `FixIssue` says "return the pull request if one is open". The compiler adds, for `pr`, "Only with `readyForGate`: leave it out with any other event." I made the stand-in obey that line on `lane-ask-branch-no-branch-given-elsewhere`: the route becomes `stuck → MarkWaiting → BranchBlocked:laneFree → TakeIssue → FixIssue`, so the next issue starts on the blocked branch and nobody is asked for another. The source says "never restart the branch over an open pull request". Fix: `formalize3/compiler/artifacts.ts:78`: leave the sentence out when a step reached from the other outcome reads the cell, or a stand-in of that outcome gives it.
2. **skill (compiler), high: the fakes contradict themselves and are too thin.** `gh pr merge` answers "Merged", but the fake `main` never moves; the version pull requests' heads exist in no repository; `npm view` serves 1.3.0 before the release is merged; `gh api` and `gh --version` are "unknown command". This is behind both real-agent results. Fix: `formalize3/compiler/artifacts.ts` (`FAKE`, line 1140): one state file for all tools, a response that can merge a branch in the fake origin, version branches created by `setup.sh`, and answers to `--version` and to `gh api` reads. Add the fields to `formalize3/model.schema.json`.
3. **skill (compiler), high: paths do not check the data that crosses states** (five of six changes pass). Fix: `formalize3/compiler/artifacts.ts`: play a distinct value per case and turn each `NEEDED` crossing into a check. `formalize3/compiler/findings.ts:92`: send `NEEDED` to the writer, not to the notes.
4. **skill (writer's guide), medium: a failed hand-off step is silent.** `failed` and `checkFailed` of `Checkpoint` and `DraftNote` go straight to `Report` (`Followup/process.fsm.json:289-323`), past `FlagTicket`: with work waiting, the ticket never gets `ready-for-human`. `checkpoint-failed` ends `resolved`, and its report does not say the checkpoint is missing. Fix: `formalize3/writer/GUIDE.md` (agent steps): a failure in a hand-off goes to the next independent step and sets a cell the report shows.
5. **skill (compiler), medium: the source's step 6 lost its composite.** Fix: `formalize3/compiler/chart.ts:1022`: keep a phase whose `src` is a numbered stage of the source, as `holdsLoop` already does for loops.
6. **skill (writer's guide), medium: `KeepWaiting` loses the exact steps.** When the comment cannot be posted, the report says "see what stopped the work" (`model.json:3679`) even if `blockNote` holds the steps. Fix: `formalize3/writer/GUIDE.md`: a fallback for a failed post reads every cell the post was made from.
7. **skill (compiler), low: an outcome may name cells its step does not write** (`FindVersionPr`). Fix: `formalize3/compiler/completeness.ts`: report a cell named in an outcome that the step neither reads nor writes.
8. **skill (writer's guide), low: moving work to another actor's process needs a departure.** `MAPPING.md` only says that "lanes have no Agent tool" does not arise. Fix: `formalize3/writer/GUIDE.md` (departures).
9. **skill (compiler), low: `MarkRestFailed` and `MarkRestCheckFailed` are plumbing.** Fix: `relayFailure` in `formalize3/compiler/model.ts:784`: compare only with failures that also leave the phase.
10. **engine, high: a real-agent check can reach real systems.** `check.sh` puts `fixtures/bin` first on the PATH, but the machine's `gh` and its token stay reachable. Fix: in `scripts/check.sh`, for real agents, remove the real copies of the faked tools from the PATH and unset their tokens.

11. **skill (compiler), low: a filed issue can be listed twice.** Each step appends `newIssues` to `filed` without looking for doubles; seen in the second real run. Fix: `formalize3/writer/GUIDE.md`: a list several steps add to filters out what it already holds.

There are no `FRICTION:` lines to quote: `LOG.md` is the driver's table.

## Three changes that would have raised the score

1. `formalize3/compiler/artifacts.ts:78`: no "Only with" line for a value another outcome's route needs (C3).
2. `formalize3/compiler/chart.ts:1022`: keep a numbered stage of the source as a phase (C4).
3. `formalize3/writer/GUIDE.md`, with a check in `formalize3/compiler/completeness.ts`: an outcome names only cells its step reads or writes, and a fallback or failure route carries on what is known (C3, C4, C5).

Finding 2 matters most for C9, which is outside the total.

## Limits of this evaluation

- I read the f4 evaluation of this scenario before scoring. Findings 1, 2, 3 and 9 are close to its findings; I reproduced each one here.
- The working tree of `formalize3/compiler/` had uncommitted changes while I worked, so line numbers there may move.
- The current scripts run more rule cases than the session's (46,197 against 31,073), with the same results.
