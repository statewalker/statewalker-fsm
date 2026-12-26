# RESULT: Follow-up

The `followup` skill as four processes, every leaf a CEL events table, no trigger or handler code. The Reviewer accepted the library after one send-back. Its last check has no hard finding and `validate --strict` is clean; four of the five generated smoke paths pass, the fifth asks for an impossible route. **No real agent has run**: every run so far used stand-ins.

The Designer ran the check script five times (four before the first review, one after the send-back), each run including one `validate --strict`. The first had two validate errors, both fixed.

## Processes

| process | purpose | states | spawns |
| --- | --- | --- | --- |
| `FollowUp` | the whole run, from what the human names to the report | `CollectIssues`, `ReportNothingToDo`, `PrepareRepositories`, `BriefLanes`; `Lanes` {`RunLanes`, `GatherLanes`, `AskBranchName`, `GiveUpOnNames`, `CheckNames`, `SetRestAside`, `CheckResume`}; `ReleaseRepository`, `NextRelease`; `HandOff` {`SumUp`, `CheckpointRootTicket`, `WriteNote`, `CheckMark`, `MarkRootTicket`, `ReportToHuman`, `CloseRun`} | `Lane` per repository, all at once; `Release` per repository, one after another |
| `Lane` | one repository's issues, strictly in sequence | `StartLane`, `NextIssue`; `ResolveIssue` {`FixIssue`, `RunGate`, `TakeVerdict`, `LandPullRequest`}; `PostWaiting`, `CheckBranch`, `PublishLane` | `Gate` per handback |
| `Gate` | the merge gate of one pull request, at most three passes | `OpenGate`, `ReviewChange`, `JudgeFindings`, `FixCritical`, `PublishVerdict` | none |
| `Release` | one repository's version pull request, publish job and npm | `StartRelease`; `Prove` {`FindVersionPullRequest`, `RunGate`, `TakeVerdict`, `CheckLowerLayers`, `CheckFirstPublish`, `MergeVersion`}; `Publish` {`StartPublishWait`, `CheckPublish`, `PauseForPublish`, `RerunPublish`, `StartNpmWait`, `ConfirmVersions`, `PauseForNpm`}; `PostReleaseWaiting`, `PublishRelease` | `Gate` |

Ends of the run: `done`, `waitingOnHuman`, `nothingToDo`, and the engine's `failed`, `checkFailed`, `childFailed`.

To start it, give `request`, `sessionBranch`, `rootRepo`, `briefsDir` and `checkoutsDir`; the other parameters have defaults.

## Owner answers

All seven were given as assumptions (`assume`).

| question | answer that held | honoured by |
| --- | --- | --- |
| q1 | Only releases follow the layer order; lanes run in parallel. A lower layer waiting on a human holds back only a change that needs its unreleased version. | `RunLanes`; `ReleaseRepository` with `NextRelease`; `CheckLowerLayers` (`needsUnreleased`) |
| q2 | The first review counts: three in all. A critical finding still open after the third leaves the pull request open, waiting on human. | `Gate`'s constant `maxPasses`; `JudgeFindings` (`passesOut`), `OpenGate` (`noPassLeft`) |
| q3 | No deadline while other lanes go on. On a decline, or no answer when everything else is finished, the rest is not started and is listed with its step. | `AskBranchName` (`declined`, `unanswered`), `GiveUpOnNames`, `SetRestAside`; asked later than the source allows, see Departures |
| q4 | 60 minutes for the publish job. A failure other than a 404 is re-run once; a second failure or a late job waits on human. Green but not served: check for a few minutes, never `released`. A 404 is not re-run. | `publishWaitMs`; `CheckPublish` (`firstFailure`, `failedAgain`, `notFound`), `PauseForPublish` (`expired`); `ConfirmVersions`, `PauseForNpm` (`notServed`) |
| q5 | No root ticket: its comments and label are skipped, none is created; the report carries the table and list, and each blocked issue its own comment. | `CheckpointRootTicket`, `WriteNote`, `CheckMark` (`noMark`), `ReportToHuman`, `SetRestAside` |
| q6 | A stopped lane's repository is still released if something merged and it has a version pull request. | `ReleaseRepository` runs for every lane; `FindVersionPullRequest` (`nothingToRelease` otherwise) |
| q7 | An issue with no green pull request waits on human with reason and steps, after a re-run of the failed jobs; the lane goes on; an issue building on it waits too. | `FixIssue` (`blocked`), `PostWaiting`, `CheckBranch`, `NextIssue` (`buildsOnWaiting`) |

## Ambiguities and decisions

- **Who merges** ("the lane … merges" / "**You** merge it"): the lane merges issue pull requests, the session the version pull request (the more specific).
- **A brand-new package** ("**You** merge it" / "Leave the version pull request … open"): left open, after the gate. One brand-new package holds the whole pull request, existing packages in it too.
- **"One fresh reviewer" / "Ask the reviewer to reproduce the fix"**: another review pass with that request, counted in the three.
- **The head moved before the merge** (implied by `expectedHeadSha`): back to the gate as a further pass; with none left, waiting on human. The expected head is the one the gate reviewed last, or the lane's own green head after lesser fixes.
- **Every issue set aside** (no end named): end `nothingToDo`. `ReportNothingToDo` writes the report and, with a root ticket, a `Progress:` comment; no note and no label.
- **A repository that cannot be prepared**: its issues wait on human with the access needed; the others go on.
- **What the gate's fix step fixes**: every fix its verdict names, not only the critical ones, so a lesser fix is not lost when the next pass brings a new verdict.
- **An agent that stops in a lane, a gate or a release**: that issue or release waits on human and the other lanes keep their results. After a stop in the middle of an issue the branch counts as held, since a pull request may be open on it.
- **"About seven issues"**: at most seven per batch (`batchSize`). Each issue is an agent call of its own; a batch decides which part of the brief it reads.
- **When issues are claimed**: in `CollectIssues`, for each issue placed in a lane.
- **Who files new issues**: the lane its own; the session what a reviewer finds.
- **Durations**: npm is checked every 30 seconds for 5 minutes ("a few minutes"). Without a figure in the source: the publish job is read every minute, CI is waited for 60 minutes, and the branch name question stays open 60 minutes. All are parameters.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| tracker, pull requests, CI (`gh`) | references in `request`, `-R <repository>` | `fixtures/bin/gh` over `fixtures/.server/state.json` |
| repositories | `gitHost`, `checkoutsDir`, `sessionBranch` | `fixtures/repos/acme/core` and `app`, built by `fixtures/setup.sh` |
| npm registry | `npmRegistry` | `fixtures/bin/npm` (`npm view` only) |
| process documents, project table, handoff notes | `rootRepo` | `fixtures/root` |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `briefsDir` | `fixtures/briefs` |

The linked documents were not supplied with the source, so their fakes are short inventions; a real run needs the real ones. The fakes were tried by hand once: listing, viewing and merging a version pull request, a merge refused on another head, npm serving the version afterwards. The fake CI is always green, so it cannot show a flake or a failed publish job. The scripted runs do not call the fakes.

## Departures

- **The branch name is asked late.** The human is asked once every running lane has ended, not when one lane stops, with one 60-minute deadline for all the lanes asked about. A table cannot see from one lane whether the others are finished (q3). A stopped lane therefore sits idle until then.
- **The publish job and npm are read by short agent calls** between engine timers: a table cannot call an outside system.
- **Issue order inside a lane** (bugs first, then what others build on, then number) is asked by the prompt. The table checks only the layer order, that each issue sits in one place, and that it is claimed.

## Findings left

Review (accepted, all minor):

- No kept path reaches `done`. The check's `smoke-FollowUp-done` asks for no repository ready and then `done`, which cannot happen: those issues wait on a human. The run made under that name did reach `done`, with one issue merged and one version released, and fails only on the route it was asked to take.
- A regression to a stale head in `MergeVersion` would fail no kept path, since the only releasing path ends `waitingOnHuman` either way. In a lane it would.
- The branch name is asked late: see Departures.
- Three `CollectIssues` stand-in cases have rows keyed on the smoke run's name: nothing to do, no repository ready (two runs), every way an issue ends. Every smoke run starts with the same `request`, so no input tells them apart.

Check, 39 rule findings, contested:

- **IMPURE** (`GatherLanes`, `StartPublishWait`, `CheckPublish`, `StartNpmWait`, `ConfirmVersions`): the clock is read only to set a timer's deadline; no condition reads it.
- **NO CASE, GAP** (`PauseForPublish`, `PauseForNpm`): their events come from timers, so their rules are `false` on purpose.
- **GAP** (`RunLanes`, `ReleaseRepository`, both `RunGate`): the case is a child finished on an end that child does not have.
- **GAP, SET FAILS** (both `TakeVerdict`): the case is a verdict file without its fields; the gate always writes them all.
- **DECLINE, SET FAILS** (`AskBranchName`): the case has no blocked lane; the state is entered only with one.
- **GAP, SET FAILS** (`GiveUpOnNames`, `CheckNames`, `SumUp`, `StartNpmWait`, `CheckBranch`): the case has a text, or an object without its fields, where the process has a complete object.
- **SET FAILS** (`FixCritical`, `FixIssue`, `LandPullRequest`, `MergeVersion`, `RerunPublish`): the case lacks a variable an earlier state always sets; the data-flow check is clean on every route.
- **SET FAILS** (`NextIssue`): the case is past the end of the queue, which an earlier rule takes.

## Untested

Step 5b, the real agent, was not done. So nothing proves what the agents write, whether they follow the prompts (tests first, branch restarts, no double comments or merges, scratch clones, port 0), or how the real `gh`, CI and npm behave. The tables check what an agent reports, not the outside system itself.

No kept smoke path runs these; only the route and rule layers cover them:

- the branch name question, its answers, its decline and its timeout, and `SetRestAside`;
- several lanes at once, a second release, a version held by a lower layer;
- the first-publish and trusted-publisher comments, `failedAgain`, `expired`, `notServed`;
- the `failed`, `checkFailed` and `childFailed` routes, and agents sent back by `revise`.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok

>    1 | vars.stoppedNow + [string(vars.blockedLanes[0].rep

>    1 | vars.laneResults.filter(l, l.repository in vars.stoppedNow || vars.blockedLanes.exists

>    1 | vars.laneResults.filter(l, l.repository in vars.stoppedNow)
                          

>    1 | size(vars.waitingAccess) > 0 || vars.laneResults.exists(l, l.status == "blocked" || size(l

>    1 | vars.pass + 1
              ^

>    1 | params.issues[vars.position]
         ^

>    1 | vars.filed + outputs.newIssues
              ^

>    1 | vars.filed + outputs.newIssues
              ^

>    1 | int(parse(files["verdict.json"]).passes)
                                          ^

>    1 | int(parse(files["verdict.json"]).passes)
                                          ^

>    1 | vars.results + [{"ref": dyn(vars.issue.ref), "status": dyn("merged"), "pullRequest": dyn(

>    1 | vars.results + [{"ref": dyn(vars.issue.ref), "status": dyn("waitingOnHuman"), "pullRequest": 

>    1 | int(parse(files["verdict.json"]).passes)
                                          ^

>    1 | int(parse(files["verdict.json"]).passes)
                                          ^

>    1 | vars.fixedInGate.map(j, string(j.title)) + outputs.fixedFindings
              ^

>    1 | vars.reruns + 1
              ^

>    1 | "The publish job is green, but npm was not confirmed to serve " + join(vars.packages.map(p, 
routes: ok (FollowUp 62 pairs, 25 covering routes; Gate 21 pairs, 10 covering routes; Lane 26 pairs, 10 covering routes; Release 49 pairs, 21 covering routes)
cases: 39 finding(s) (50 table leaves, 33535 cases, 70 from cases.json)
  unreached Release/Publish/PauseForPublish: rule 1 (checkAgain) never holds in 9 cases
  unreached Release/Publish/PauseForPublish: rule 2 (expired) never holds in 9 cases
  unreached Release/Publish/PauseForNpm: rule 1 (checkAgain) never holds in 9 cases
  unreached Release/Publish/PauseForNpm: rule 2 (notServed) never holds in 9 cases
paths-needed: 114 crossings, 99 no path checks
dataflow: ok (188 required reads checked on every route)
covering routes of FollowUp (25; 5 smoke paths):
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:lanesFinished → ReleaseRepository:releaseEnded → NextRelease:releasesFinished → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noNote → HandOff/CheckMark:noMark → HandOff/ReportToHuman:failed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:named → Lanes/CheckNames:restLeft → Lanes/SetRestAside:revise → Lanes/SetRestAside:restSetAside → Lanes/CheckResume:resumeLeft → Lanes/RunLanes:childFailed
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noteNeeded → HandOff/WriteNote:revise → HandOff/WriteNote:noteWritten → HandOff/CheckMark:noMark → HandOff/ReportToHuman:failed
  CollectIssues:nothingToFix → ReportNothingToDo:revise → ReportNothingToDo:nothingToDo
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noNote → HandOff/CheckMark:markNeeded → HandOff/MarkRootTicket:revise → HandOff/MarkRootTicket:marked → HandOff/ReportToHuman:failed
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noNote → HandOff/CheckMark:noMark → HandOff/ReportToHuman:revise → HandOff/ReportToHuman:reported → HandOff/CloseRun:waitingOnHuman
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:declined → Lanes/CheckNames:nameNeeded → Lanes/AskBranchName:named → Lanes/CheckNames:lanesNamed → Lanes/RunLanes:childFailed
  CollectIssues:revise → CollectIssues:failed
  CollectIssues:collected → PrepareRepositories:revise → PrepareRepositories:failed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:revise → BriefLanes:failed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:unanswered → Lanes/GiveUpOnNames:gaveUp → Lanes/SetRestAside:restSetAside → Lanes/CheckResume:resumeLeft → Lanes/RunLanes:childFailed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:lanesFinished → ReleaseRepository:releaseEnded → NextRelease:releaseLeft → ReleaseRepository:childFailed
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:revise → HandOff/CheckpointRootTicket:revise → HandOff/CheckpointRootTicket:checkFailed → HandOff/CheckMark:noMark → HandOff/ReportToHuman:failed
  CollectIssues:revise → CollectIssues:revise → CollectIssues:checkFailed
  CollectIssues:collected → PrepareRepositories:revise → PrepareRepositories:revise → PrepareRepositories:checkFailed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:revise → BriefLanes:revise → BriefLanes:checkFailed
  CollectIssues:nothingToFix → ReportNothingToDo:revise → ReportNothingToDo:revise → ReportNothingToDo:checkFailed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:reask → Lanes/AskBranchName:named → Lanes/CheckNames:lanesNamed → Lanes/RunLanes:childFailed
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noteNeeded → HandOff/WriteNote:revise → HandOff/WriteNote:revise → HandOff/WriteNote:checkFailed → HandOff/CheckMark:noMark → HandOff/ReportToHuman:failed
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noNote → HandOff/CheckMark:noMark → HandOff/ReportToHuman:reported → HandOff/CloseRun:done
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noNote → HandOff/CheckMark:noMark → HandOff/ReportToHuman:revise → HandOff/ReportToHuman:revise → HandOff/ReportToHuman:checkFailed
  CollectIssues:collected → PrepareRepositories:noRepositoryReady → HandOff/SumUp:summedUp → HandOff/CheckpointRootTicket:noNote → HandOff/CheckMark:markNeeded → HandOff/MarkRootTicket:revise → HandOff/MarkRootTicket:revise → HandOff/MarkRootTicket:checkFailed → HandOff/ReportToHuman:failed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:named → Lanes/CheckNames:restLeft → Lanes/SetRestAside:restSetAside → Lanes/CheckResume:lanesFinished → ReleaseRepository:childFailed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:named → Lanes/CheckNames:restLeft → Lanes/SetRestAside:revise → Lanes/SetRestAside:revise → Lanes/SetRestAside:checkFailed → Lanes/CheckResume:resumeLeft → Lanes/RunLanes:childFailed
  CollectIssues:collected → PrepareRepositories:prepared → BriefLanes:briefed → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:named → Lanes/CheckNames:restLeft → Lanes/SetRestAside:failed → Lanes/CheckResume:resumeLeft → Lanes/RunLanes:lanesEnded → Lanes/GatherLanes:branchNeeded → Lanes/AskBranchName:named → Lanes/CheckNames:restLeft → Lanes/SetRestAside:restSetAside → Lanes/CheckResume:resumeLeft → Lanes/RunLanes:childFailed
rule cases (one per leaf and event):
  FollowUp/CollectIssues:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CollectIssues:nothingToFix ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CollectIssues:collected ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/PrepareRepositories:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/PrepareRepositories:noRepositoryReady ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/PrepareRepositories:prepared ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/BriefLanes:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/BriefLanes:briefed ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/ReportNothingToDo:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/ReportNothingToDo:nothingToDo ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/RunLanes:lanesEnded ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/GatherLanes:lanesFinished ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/GatherLanes:branchNeeded ← {"gitHost":"$FIXTURES/repos","npmRegistry":"$FIXTURES/registry","inCloud":false,"batchSize":7,"ciWaitMs":3600000,"publishWaitMs":3000,"publishCheckEveryMs":300,"npmWaitMs":3000,"npmCheckEveryMs":300,"
  FollowUp/AskBranchName:reask ← branch answered {"branch":"claude/follow-ups"}
  FollowUp/AskBranchName:unanswered ← branch expired
  FollowUp/AskBranchName:named ← branch answered {"branch":"claude/follow-ups-2"}
  FollowUp/AskBranchName:declined ← branch declined
  FollowUp/GiveUpOnNames:gaveUp ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckNames:lanesNamed ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckNames:nameNeeded ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckNames:restLeft ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/SetRestAside:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/SetRestAside:restSetAside ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckResume:lanesFinished ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckResume:resumeLeft ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/NextRelease:releasesFinished ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/NextRelease:releaseLeft ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/ReleaseRepository:releaseEnded ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/SumUp:summedUp ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckpointRootTicket:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckpointRootTicket:noteNeeded ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckpointRootTicket:noNote ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/WriteNote:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/WriteNote:noteWritten ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckMark:noMark ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CheckMark:markNeeded ← {"gitHost":"$FIXTURES/repos","npmRegistry":"$FIXTURES/registry","inCloud":false,"batchSize":7,"ciWaitMs":3600000,"publishWaitMs":3000,"publishCheckEveryMs":300,"npmWaitMs":3000,"npmCheckEveryMs":300,"
  FollowUp/MarkRootTicket:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/MarkRootTicket:marked ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/ReportToHuman:reported ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/ReportToHuman:revise ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CloseRun:done ← {"gitHost":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-skill/work/.home/smoke-FollowUp-done/world/repos","npmRegistry":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s7-followup-ski
  FollowUp/CloseRun:waitingOnHuman ← {"gitHost":"$FIXTURES/repos","npmRegistry":"$FIXTURES/registry","inCloud":false,"batchSize":7,"ciWaitMs":3600000,"publishWaitMs":3000,"publishCheckEveryMs":300,"npmWaitMs":3000,"npmCheckEveryMs":300,"
  Gate/OpenGate:passOpened ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/OpenGate:noPassLeft ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/ReviewChange:revise ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"","ticket":"acme/core#11","risk":"identity and credentials","passesUsed":0,"earlierRecords":"
  Gate/ReviewChange:reviewed ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"","ticket":"acme/core#11","risk":"identity and credentials","passesUsed":0,"earlierRecords":"
  Gate/JudgeFindings:revise ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"","ticket":"acme/core#11","risk":"identity and credentials","passesUsed":0,"earlierRecords":"
  Gate/JudgeFindings:merge ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/JudgeFindings:fixCritical ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/JudgeFindings:passesOut ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/JudgeFindings:reproductionNeeded ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/JudgeFindings:leftToHuman ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/FixCritical:revise ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"","ticket":"acme/core#11","risk":"identity and credentials","passesUsed":0,"earlierRecords":"
  Gate/FixCritical:blocked ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"","ticket":"acme/core#11","risk":"identity and credentials","passesUsed":0,"earlierRecords":"
  Gate/FixCritical:fixed ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/PublishVerdict:merge ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Gate/PublishVerdict:waitingOnHuman ← {"id":"acme-core-pr41-1","repository":"acme/core","checkout":"/work/acme/core","pullRequest":41,"headSha":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","ticket":"acme/core#11","risk":"identity and creden
  Lane/StartLane:started ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/NextIssue:issueLeft ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/NextIssue:buildsOnWaiting ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/NextIssue:noIssueLeft ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/FixIssue:revise ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/FixIssue:handedBack ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/FixIssue:blocked ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/RunGate:judged ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/TakeVerdict:merge ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/TakeVerdict:waitingOnHuman ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/LandPullRequest:revise ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/LandPullRequest:merged ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/LandPullRequest:headMoved ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/PostWaiting:revise ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/PostWaiting:posted ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/CheckBranch:branchBlocked ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/CheckBranch:branchFree ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/PublishLane:finished ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Lane/PublishLane:blocked ← {"id":"acme-app","repository":"acme/app","checkout":"/work/acme/app","issues":[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""}
  Release/StartRelease:started ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/FindVersionPullRequest:revise ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/FindVersionPullRequest:nothingToRelease ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/FindVersionPullRequest:handedBack ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/RunGate:judged ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/TakeVerdict:merge ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"$FI
  Release/TakeVerdict:waitingOnHuman ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"$FI
  Release/CheckLowerLayers:clear ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckLowerLayers:needsUnreleased ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[{"repository":"ac
  Release/CheckFirstPublish:alreadyPublished ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckFirstPublish:brandNew ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"$FI
  Release/MergeVersion:revise ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/MergeVersion:merged ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"$FI
  Release/MergeVersion:headMoved ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"$FI
  Release/StartPublishWait:publishWaitSet ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckPublish:revise ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckPublish:published ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckPublish:stillRunning ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckPublish:notFound ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckPublish:firstFailure ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/CheckPublish:failedAgain ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/RerunPublish:revise ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/RerunPublish:rerun ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"$FI
  Release/StartNpmWait:npmWaitSet ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/ConfirmVersions:revise ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/ConfirmVersions:served ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/ConfirmVersions:notServedYet ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/PostReleaseWaiting:revise ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/PostReleaseWaiting:posted ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"$FI
  Release/PublishRelease:released ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/PublishRelease:waitingOnHuman ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
  Release/PublishRelease:nothingToRelease ← {"id":"acme-core","repository":"acme/core","checkout":"/work/acme/core","mechanics":"Merging the version pull request starts the publish job.","merged":["acme/core#11"],"unreleased":[],"rootRepo":"/tm
smoke: 5 path(s) generated: smoke-FollowUp-done, smoke-FollowUp-nothingToDo, smoke-FollowUp-waitingOnHuman, smoke-FollowUp-waitingOnHuman-2, smoke-FollowUp-waitingOnHuman-3
  NEEDED      FollowUp: var lanesToRun (BriefLanes, GatherLanes, AskBranchName → RunLanes, AskBranchName, CheckResume): no path checks it where it is used
  NEEDED      FollowUp: var blockedLanes (GatherLanes, AskBranchName, GiveUpOnNames → AskBranchName, GiveUpOnNames, CheckNames): no path checks it where it is used
  NEEDED      FollowUp: var stoppedNow (GatherLanes, AskBranchName, GiveUpOnNames, CheckNames → AskBranchName, GiveUpOnNames, CheckNames): no path checks it where it is used
  NEEDED      FollowUp: var askDeadline (GatherLanes → AskBranchName): no path checks it where it is used
  NEEDED      FollowUp: var lanesSetAside (GiveUpOnNames, CheckNames → SetRestAside): no path checks it where it is used
  NEEDED      FollowUp: var stopped (GiveUpOnNames, CheckNames → GatherLanes): no path checks it where it is used
  NEEDED      FollowUp: parameter id of Lane (RunLanes → Lane/RunGate, Lane/PublishLane): no path checks it where it is used
  NEEDED      FollowUp: parameter repository of Lane (RunLanes → Lane/RunGate, Lane/PublishLane): no path checks it where it is used
  NEEDED      FollowUp: parameter checkout of Lane (RunLanes → Lane/RunGate): no path checks it where it is used
  NEEDED      FollowUp: parameter issues of Lane (RunLanes → Lane/NextIssue, Lane/CheckBranch, Lane/PublishLane): no path checks it where it is used
  NEEDED      FollowUp: parameter from of Lane (RunLanes → Lane/StartLane): no path checks it where it is used
  NEEDED      FollowUp: parameter earlier of Lane (RunLanes → Lane/StartLane): no path checks it where it is used
FAIL       smoke-FollowUp-done (route PrepareRepositories:noRepositoryReady: not found after CollectIssues;route !BriefLanes: entered;route !RunLanes: entered)
PASS       smoke-FollowUp-nothingToDo (nothingToDo)
PASS       smoke-FollowUp-waitingOnHuman-2 (waitingOnHuman)
PASS       smoke-FollowUp-waitingOnHuman-3 (waitingOnHuman)
PASS       smoke-FollowUp-waitingOnHuman (waitingOnHuman)
smoke kept: 4 path(s); unreproduced: 1 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 40
  RULE/GAP: RULE  GAP         FollowUp/Lanes/RunLanes: 54 of 156 cases match no rule with every form answered and no re-ask, e.g. children done
  RULE/IMPURE: RULE  IMPURE      FollowUp/Lanes/GatherLanes: a rule reads the clock: int(state.enteredAt) + int(params.branchNameWaitMs)
  RULE/DECLINE: RULE  DECLINE     FollowUp/Lanes/AskBranchName: 66 cases decline a form no rule takes (the engine asks it again), e.g. branch declined; blockedLanes=[]; lanesToRun=[]; stoppedNow=[]
  RULE/SET: RULE  SET FAILS   FollowUp/Lanes/AskBranchName: declined: its when holds but its set or reason fails in 66 cases, e.g. branch declined; blockedLanes=[]; lanesToRun=[]; stoppedNow=[]: No such key: index out of bounds, index 0 >= size undefined
  RULE/GAP: RULE  GAP         FollowUp/Lanes/GiveUpOnNames: 105 of 112 cases match no rule with every form answered and no re-ask, e.g. laneResults=["x"]; stoppedNow=[]; blockedLanes=[]; stopped=absent
  RULE/SET: RULE  SET FAILS   FollowUp/Lanes/GiveUpOnNames: gaveUp: its when holds but its set or reason fails in 105 cases, e.g. laneResults=["x"]; stoppedNow=[]; blockedLanes=[]; stopped=absent: No such key: repository
  RULE/SET: RULE  SET FAILS   FollowUp/Lanes/CheckNames: restLeft: its when holds but its set or reason fails in 138 cases, e.g. blockedLanes=[]; stoppedNow=["x"]; laneResults=["x"]; stopped=absent: No such key: repository
  RULE/GAP: RULE  GAP         FollowUp/ReleaseRepository: 72 of 228 cases match no rule with every form answered and no re-ask, e.g. children done
  RULE/GAP: RULE  GAP         FollowUp/HandOff/SumUp: 39 of 140 cases match no rule with every form answered and no re-ask, e.g. waitingAccess=[]; laneResults=["x"]; releaseResults=[]
  RULE/SET: RULE  SET FAILS   FollowUp/HandOff/SumUp: summedUp: its when holds but its set or reason fails in 39 cases, e.g. waitingAccess=[]; laneResults=["x"]; releaseResults=[]: No such key: issues
  RULE/SET: RULE  SET FAILS   Gate/FixCritical: fixed: its when holds but its set or reason fails in 9 cases, e.g. fixedSha="2222222222222222222222222222222222222222"; event="fixed"; ci="green"; headSha="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"; pass=absent; fixedInGate=absent; verdict=absent; blockedBy=""; unblockSteps="": No such key: pass
  RULE/SET: RULE  SET FAILS   Lane/NextIssue: issueLeft: its when holds but its set or reason fails in 1 cases, e.g. position=2; results=[]; issues=[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"revocation","note":""},{"ref":"acme/app#22","title":"Show why a session ended","kind":"feature","buildsOn":[": No such key: index out of bounds, index 2 >= size 2
  RULE/SET: RULE  SET FAILS   Lane/ResolveIssue/FixIssue: handedBack: its when holds but its set or reason fails in 27 cases, e.g. ref="x"; pullRequest=41; head="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"; newIssues=[]; event="handedBack"; issue.ref="x"; ci="green"; tests=["refuses a revoked token (failing before the fix)"]; filed=absent; blockedBy=""; unblockSteps="": No such key: filed
  RULE/SET: RULE  SET FAILS   Lane/ResolveIssue/FixIssue: blocked: its when holds but its set or reason fails in 6 cases, e.g. ref="x"; pullRequest=0; head=""; newIssues=["acme/app#91"]; event="blocked"; issue.ref="x"; ci="none"; tests=[]; filed=absent; blockedBy="The fix needs an API key only the owner holds."; unblockSteps="Add the secret PAYMENTS_KEY to the repo: No such key: filed
  RULE/GAP: RULE  GAP         Lane/ResolveIssue/RunGate: 54 of 156 cases match no rule with every form answered and no re-ask, e.g. children done
  RULE/GAP: RULE  GAP         Lane/ResolveIssue/TakeVerdict: 78 of 80 cases match no rule with every form answered and no re-ask, e.g. filed=[]; fixedInGate=""; handback.ref=absent; handback.pullRequest=absent; verdict.json
  RULE/SET: RULE  SET FAILS   Lane/ResolveIssue/TakeVerdict: merge: its when holds but its set or reason fails in 54 cases, e.g. filed=[]; fixedInGate=""; handback.ref=absent; handback.pullRequest=absent; verdict.json: No such key: passes
  RULE/SET: RULE  SET FAILS   Lane/ResolveIssue/TakeVerdict: waitingOnHuman: its when holds but its set or reason fails in 12 cases, e.g. filed=[]; fixedInGate=""; handback.ref=absent; handback.pullRequest=absent; verdict.json: No such key: passes
  RULE/SET: RULE  SET FAILS   Lane/ResolveIssue/LandPullRequest: merged: its when holds but its set or reason fails in 3 cases, e.g. mergeCommit="5555555555555555555555555555555555555555"; findingsFixed=["Refuse a request with a missing scope"]; landIssues=[]; squashedHead="x"; event="merged"; landedRef="x"; issue.ref="x"; recordPosted=true; issueClosed=true; results=abs: No such key: results
  RULE/GAP: RULE  GAP         Lane/CheckBranch: 99 of 102 cases match no rule with every form answered and no re-ask, e.g. branchHeld=false; position=0; results=[]; issue.ref=absent; openPullRequest=0; waitReason=""; waitSteps=""; comment=""; filed=[]; issues=[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"rev
  RULE/SET: RULE  SET FAILS   Lane/CheckBranch: branchFree: its when holds but its set or reason fails in 99 cases, e.g. branchHeld=false; position=0; results=[]; issue.ref=absent; openPullRequest=0; waitReason=""; waitSteps=""; comment=""; filed=[]; issues=[{"ref":"acme/app#21","title":"Sessions outlive a revoked token","kind":"bug","buildsOn":[],"risk":"rev: No such key: ref
  RULE/GAP: RULE  GAP         Release/Prove/RunGate: 54 of 156 cases match no rule with every form answered and no re-ask, e.g. children done
  RULE/GAP: RULE  GAP         Release/Prove/TakeVerdict: 69 of 71 cases match no rule with every form answered and no re-ask, e.g. filed=[]; fixedInGate=""; handback.pullRequest=absent; verdict.json
  RULE/SET: RULE  SET FAILS   Release/Prove/TakeVerdict: merge: its when holds but its set or reason fails in 45 cases, e.g. filed=[]; fixedInGate=""; handback.pullRequest=absent; verdict.json: No such key: passes
  RULE/SET: RULE  SET FAILS   Release/Prove/TakeVerdict: waitingOnHuman: its when holds but its set or reason fails in 12 cases, e.g. filed=[]; fixedInGate=""; handback.pullRequest=absent; verdict.json: No such key: passes
  RULE/SET: RULE  SET FAILS   Release/Prove/MergeVersion: merged: its when holds but its set or reason fails in 3 cases, e.g. mergeCommit="6666666666666666666666666666666666666666"; fixedFindings=["Refuse a request with a missing scope"]; event="merged"; recordPosted=true; fixedInGate=absent; movedTo=""; handback.headSha=absent; handback.pullRequest=absent: No such key: fixedInGate
  RULE/IMPURE: RULE  IMPURE      Release/Publish/StartPublishWait: a rule reads the clock: int(state.enteredAt) + int(params.publishWaitMs)
  RULE/IMPURE: RULE  IMPURE      Release/Publish/CheckPublish: a rule reads the clock: int(state.enteredAt) + int(params.publishCheckEveryMs)
  RULE/NO: RULE  NO CASE     Release/Publish/PauseForPublish: checkAgain: no case makes its rule hold (when false)
  RULE/NO: RULE  NO CASE     Release/Publish/PauseForPublish: expired: no case makes its rule hold (when false)
  RULE/GAP: RULE  GAP         Release/Publish/PauseForPublish: 9 of 9 cases match no rule with every form answered and no re-ask, e.g. no input
  RULE/SET: RULE  SET FAILS   Release/Publish/RerunPublish: rerun: its when holds but its set or reason fails in 3 cases, e.g. flakeIssue="acme/core#92"; rerunCommit="x"; mergeSha="x"; reruns=absent; filed=absent: No such key: reruns
  RULE/IMPURE: RULE  IMPURE      Release/Publish/StartNpmWait: a rule reads the clock: int(state.enteredAt) + int(params.npmWaitMs)
  RULE/GAP: RULE  GAP         Release/Publish/StartNpmWait: 42 of 73 cases match no rule with every form answered and no re-ask, e.g. packages=["x"]; mergeSha=""; npmWaitMs=3000
  RULE/SET: RULE  SET FAILS   Release/Publish/StartNpmWait: npmWaitSet: its when holds but its set or reason fails in 42 cases, e.g. packages=["x"]; mergeSha=""; npmWaitMs=3000: No such key: name
  RULE/IMPURE: RULE  IMPURE      Release/Publish/ConfirmVersions: a rule reads the clock: int(state.enteredAt) + int(params.npmCheckEveryMs)
  RULE/NO: RULE  NO CASE     Release/Publish/PauseForNpm: checkAgain: no case makes its rule hold (when false)
  RULE/NO: RULE  NO CASE     Release/Publish/PauseForNpm: notServed: no case makes its rule hold (when false)
  RULE/GAP: RULE  GAP         Release/Publish/PauseForNpm: 9 of 9 cases match no rule with every form answered and no re-ask, e.g. no input
  smoke: FAIL       smoke-FollowUp-done (route PrepareRepositories:noRepositoryReady: not found after CollectIssues;route !BriefLanes: entered;route !RunLanes: entered) (logs/check/smoke-FollowUp-done.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Shared as Run's shared data
  actor Person
  participant Release as Release
  participant Release_agent as Release agent
  FollowUp->>FollowUp_agent: CollectIssues (gitHost, request, rootRepo)
  FollowUp_agent-->>FollowUp: CollectIssues_rounds, claimed, found, laneResults, plan, releaseResults, rootTicket, setAside, waitingAccess, waitingRest
  FollowUp->>FollowUp_agent: PrepareRepositories (checkoutsDir, inCloud, plan)
  FollowUp_agent-->>FollowUp: PrepareRepositories_rounds, repositories, unreachable, waitingAccess
  FollowUp->>FollowUp_agent: ReportNothingToDo (report.md, rootTicket, setAside)
  FollowUp_agent-->>FollowUp: report.md, ReportNothingToDo_rounds, postedLink
  FollowUp->>FollowUp_agent: BriefLanes (lane-brief.md, batchSize, briefsDir, plan, repositories)
  FollowUp_agent-->>FollowUp: lane-brief.md, BriefLanes_rounds, lanes, lanesToRun
  Note over FollowUp: HandOff
  FollowUp->>FollowUp_agent: CheckpointRootTicket (laneResults, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: CheckpointRootTicket_rounds, noteReason, progress, progressLink
  FollowUp->>FollowUp_agent: WriteNote (handoff-note.md, laneResults, noteReason, progress, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: handoff-note.md, WriteNote_rounds, note, noteCommit, noteLink, notePath
  FollowUp->>FollowUp_agent: MarkRootTicket (laneResults, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: MarkRootTicket_rounds, mark, markedAs, wayfinder
  FollowUp->>FollowUp_agent: ReportToHuman (report.md, laneResults, mark, note, progress, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: report.md, ReportToHuman_rounds
  Note over FollowUp: again: CheckpointRootTicket —checkFailed→ CheckMark
  Note over FollowUp: again: CheckpointRootTicket —failed→ CheckMark
  Note over FollowUp: again: WriteNote —noteWritten→ CheckMark
  Note over FollowUp: again: WriteNote —checkFailed→ CheckMark
  Note over FollowUp: again: WriteNote —failed→ CheckMark
  Note over FollowUp: again: MarkRootTicket —marked→ ReportToHuman
  Note over FollowUp: again: MarkRootTicket —checkFailed→ ReportToHuman
  Note over FollowUp: again: MarkRootTicket —failed→ ReportToHuman
  Note over FollowUp: Lanes
  loop each item of vars.lanesToRun
    FollowUp->>+Lane: RunLanes spawns Lane (id, repository, checkout, issues, from, earlier, usedBranches, branch, brief, batchSize, rootRepo, briefsDir, gitHost, ciWaitMs)
      Note over Lane: ResolveIssue
      Lane->>Lane_agent: FixIssue (batch, branch, ciWaitMs, filed, issue, previousMerge, results)
      Lane_agent-->>Lane: FixIssue_rounds, blockedBy, branchHeld, ci, filed, fixedInGate, handback, head, lastReviewedSha, newIssues, openPullRequest, passesUsed, pullRequest, records, ref, tests, unblockSteps, waitReason, waitSteps
      loop each item of [vars.handback]
        Lane->>+Gate: RunGate spawns Gate (repository, checkout, rootRepo, briefsDir, gitHost, ciWaitMs, id, pullRequest, headSha, ticket, risk, passesUsed, earlierRecords, lastReviewedSha)
          Gate->>Gate_agent: ReviewChange (briefsDir, headSha, lastReviewedSha, pass, records, reproduction, risk)
          Gate_agent-->>Gate: ReviewChange_rounds, findings, reviewedSha
          Gate->>Shared: PublishVerdict writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (filed, findings, fixedInGate, headSha, pass, records)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, filedNow, gateLine, judged, lastReviewedSha, mergeLine, pass, records, reproduction, request, steps, verdict, waitReason, waitSteps
          Gate->>Gate_agent: FixCritical (ciWaitMs, fixedInGate, headSha, pass, verdict)
          Gate_agent-->>Gate: FixCritical_rounds, blockedBy, ci, fixedInGate, fixedSha, headSha, pass, unblockSteps, waitReason, waitSteps
          Note over Gate: again: ReviewChange —checkFailed→ PublishVerdict
          Note over Gate: again: ReviewChange —failed→ PublishVerdict
          Note over Gate: again: JudgeFindings —merge→ PublishVerdict
          Note over Gate: again: JudgeFindings —reproductionNeeded→ ReviewChange
          Note over Gate: again: JudgeFindings —passesOut→ PublishVerdict
          Note over Gate: again: JudgeFindings —leftToHuman→ PublishVerdict
          Note over Gate: again: JudgeFindings —checkFailed→ PublishVerdict
          Note over Gate: again: JudgeFindings —failed→ PublishVerdict
          Note over Gate: again: FixCritical —fixed→ ReviewChange
          Note over Gate: again: FixCritical —blocked→ PublishVerdict
          Note over Gate: again: FixCritical —checkFailed→ PublishVerdict
          Note over Gate: again: FixCritical —failed→ PublishVerdict
        Gate-->>-Lane: merge | waitingOnHuman (RunGate joins)
      end
      Shared-->>Lane: TakeVerdict reads gates/*.json
      Lane->>Lane_agent: LandPullRequest (verdict.json, branch, ciWaitMs, filed, fixedInGate, handback, issue, position, results)
      Lane_agent-->>Lane: LandPullRequest_rounds, filed, findingsFixed, handback, issueClosed, landIssues, landedRef, mergeCommit, movedTo, position, previousMerge, recordPosted, results, squashedHead
      Note over Lane: again: LandPullRequest —headMoved→ RunGate
      Lane->>Lane_agent: PostWaiting (issue, openPullRequest, waitReason, waitSteps)
      Lane_agent-->>Lane: PostWaiting_rounds, comment, commentLink, postedRef
      Lane->>Shared: PublishLane writes lanes/*.json
      Note over Lane: again: ResolveIssue —merged→ NextIssue
      Note over Lane: again: ResolveIssue —blocked→ PostWaiting
      Note over Lane: again: ResolveIssue —waitingOnHuman→ PostWaiting
      Note over Lane: again: ResolveIssue —checkFailed→ PostWaiting
      Note over Lane: again: ResolveIssue —failed→ PostWaiting
      Note over Lane: again: ResolveIssue —childFailed→ PostWaiting
      Note over Lane: again: PostWaiting —checkFailed→ CheckBranch
      Note over Lane: again: PostWaiting —failed→ CheckBranch
      Note over Lane: again: CheckBranch —branchBlocked→ PublishLane
      Note over Lane: again: CheckBranch —branchFree→ NextIssue
    Lane-->>-FollowUp: finished | blocked (RunLanes joins)
  end
  Shared-->>FollowUp: GatherLanes reads lanes/*.json
  FollowUp->>Person: AskBranchName: asks branch
  Person-->>FollowUp: answers branch
  FollowUp->>FollowUp_agent: SetRestAside (lanesSetAside, waitingRest)
  FollowUp_agent-->>FollowUp: SetRestAside_rounds, restAside, waitingRest
  Note over FollowUp: again: AskBranchName —declined→ CheckNames
  Note over FollowUp: again: CheckNames —nameNeeded→ AskBranchName
  Note over FollowUp: again: CheckNames —lanesNamed→ RunLanes
  Note over FollowUp: again: GiveUpOnNames —gaveUp→ SetRestAside
  Note over FollowUp: again: SetRestAside —checkFailed→ CheckResume
  Note over FollowUp: again: SetRestAside —failed→ CheckResume
  Note over FollowUp: again: CheckResume —resumeLeft→ RunLanes
  loop each item of [vars.lanes[size(vars.releaseResults)]]
    FollowUp->>+Release: ReleaseRepository spawns Release (id, repository, checkout, mechanics, merged, unreleased, rootRepo, briefsDir, gitHost, npmRegistry, ciWaitMs, publishWaitMs, publishCheckEveryMs, npmWaitMs, npmCheckEveryMs)
      Note over Release: Prove
      Release->>Release_agent: FindVersionPullRequest (ciWaitMs, merged, npmRegistry)
      Release_agent-->>Release: FindVersionPullRequest_rounds, ci, fixedInGate, handback, head, lastReviewedSha, needs, noRelease, packages, passesUsed, pullRequest, records, releases, requires, status
      loop each item of [vars.handback]
        Release->>+Gate: RunGate spawns Gate (repository, checkout, rootRepo, briefsDir, gitHost, ciWaitMs, id, pullRequest, headSha, ticket, risk, passesUsed, earlierRecords, lastReviewedSha)
          Gate->>Gate_agent: ReviewChange (briefsDir, headSha, lastReviewedSha, pass, records, reproduction, risk)
          Gate_agent-->>Gate: ReviewChange_rounds, findings, reviewedSha
          Gate->>Shared: PublishVerdict writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (filed, findings, fixedInGate, headSha, pass, records)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, filedNow, gateLine, judged, lastReviewedSha, mergeLine, pass, records, reproduction, request, steps, verdict, waitReason, waitSteps
          Gate->>Gate_agent: FixCritical (ciWaitMs, fixedInGate, headSha, pass, verdict)
          Gate_agent-->>Gate: FixCritical_rounds, blockedBy, ci, fixedInGate, fixedSha, headSha, pass, unblockSteps, waitReason, waitSteps
          Note over Gate: again: ReviewChange —checkFailed→ PublishVerdict
          Note over Gate: again: ReviewChange —failed→ PublishVerdict
          Note over Gate: again: JudgeFindings —merge→ PublishVerdict
          Note over Gate: again: JudgeFindings —reproductionNeeded→ ReviewChange
          Note over Gate: again: JudgeFindings —passesOut→ PublishVerdict
          Note over Gate: again: JudgeFindings —leftToHuman→ PublishVerdict
          Note over Gate: again: JudgeFindings —checkFailed→ PublishVerdict
          Note over Gate: again: JudgeFindings —failed→ PublishVerdict
          Note over Gate: again: FixCritical —fixed→ ReviewChange
          Note over Gate: again: FixCritical —blocked→ PublishVerdict
          Note over Gate: again: FixCritical —checkFailed→ PublishVerdict
          Note over Gate: again: FixCritical —failed→ PublishVerdict
        Gate-->>-Release: merge | waitingOnHuman (RunGate joins)
      end
      Shared-->>Release: TakeVerdict reads gates/*.json
      Release->>Release_agent: MergeVersion (verdict.json, ciWaitMs, fixedInGate, handback)
      Release_agent-->>Release: MergeVersion_rounds, findingsFixed, fixedFindings, handback, mergeCommit, mergeSha, movedTo, recordPosted, waitKind, waitReason, waitSteps
      Note over Release: again: MergeVersion —headMoved→ RunGate
      Note over Release: Publish
      Release->>Release_agent: CheckPublish (mergeSha, packages, reruns)
      Release_agent-->>Release: CheckPublish_rounds, jobCommit, jobError, jobState, nextPublishCheck, packageNotFound, waitKind, waitReason, waitSteps
      Release->>Release_agent: RerunPublish (filed, mergeSha, reruns, waitReason)
      Release_agent-->>Release: RerunPublish_rounds, filed, flakeIssue, rerunCommit, reruns
      Release->>Release_agent: ConfirmVersions (mergeSha, npmRegistry, packages)
      Release_agent-->>Release: ConfirmVersions_rounds, nextNpmCheck, npmCommit, servedVersions, status
      Note over Release: again: PauseForPublish —checkAgain→ CheckPublish
      Note over Release: again: RerunPublish —rerun→ StartPublishWait
      Note over Release: again: PauseForNpm —checkAgain→ ConfirmVersions
      Release->>Shared: PublishRelease writes releases/*.json
      Release->>Release_agent: PostReleaseWaiting (handback, packages, waitKind, waitReason, waitSteps)
      Release_agent-->>Release: PostReleaseWaiting_rounds, comment, commentLink, commentText
      Note over Release: again: Prove —needsUnreleased→ PostReleaseWaiting
      Note over Release: again: Prove —brandNew→ PostReleaseWaiting
      Note over Release: again: Prove —checkFailed→ PostReleaseWaiting
      Note over Release: again: Prove —failed→ PostReleaseWaiting
      Note over Release: again: Prove —childFailed→ PostReleaseWaiting
      Note over Release: again: Publish —served→ PublishRelease
      Note over Release: again: Publish —notFound→ PostReleaseWaiting
      Note over Release: again: Publish —failedAgain→ PostReleaseWaiting
      Note over Release: again: Publish —expired→ PostReleaseWaiting
      Note over Release: again: Publish —notServed→ PostReleaseWaiting
      Note over Release: again: Publish —checkFailed→ PostReleaseWaiting
      Note over Release: again: Publish —failed→ PostReleaseWaiting
      Note over Release: again: PostReleaseWaiting —posted→ PublishRelease
      Note over Release: again: PostReleaseWaiting —checkFailed→ PublishRelease
      Note over Release: again: PostReleaseWaiting —failed→ PublishRelease
    Release-->>-FollowUp: released | nothingToRelease | waitingOnHuman (ReleaseRepository joins)
  end
  Shared-->>FollowUp: NextRelease reads releases/*.json
  Note over FollowUp: again: NextRelease —releaseLeft→ ReleaseRepository
  Note over FollowUp: again: NextRelease —releasesFinished→ HandOff
```

## Review

Verdict: `accepted`.

- **design** No kept path reaches the source's end 'done' (all merged and released). smoke-FollowUp-done asks an infeasible route, and the run made under that name did reach done. Fix: Name it in RESULT.md, as MAPPING.md 'For RESULT.md' does. (minor)
- **design** The stale-head stand-in row for Release/Prove/MergeVersion cannot fail a kept path on a regression, since the only releasing run ends waitingOnHuman either way. Release/Prove/TakeVerdict does set the reviewed head. Fix: None needed beyond naming the limit in RESULT.md. (minor)
- **design** The branch name is asked only after every running lane has ended, with one deadline for all the lanes asked about, not when a lane stops. Fix: Name it in RESULT.md (already under 'For RESULT.md'). (minor)
- **design** Some CollectIssues stand-in rows are keyed on the smoke run's file name, because every smoke run starts with the same request. Fix: Name it in RESULT.md (already under 'For RESULT.md'). (minor)
- **design** Not run by any generated smoke run: the branch-name question and its answers, several lanes at once, a version held by a lower layer, the first-publish and trusted-publisher comments, expired and notServed. No real agent has run. Fix: Keep the list in RESULT.md. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 40 advisory finding(s).
