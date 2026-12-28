# Evaluation: s7-followup-skill (l1, Formalize3)

Total: **18 / 24**. C9: **pass**.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict` on my copy: `valid: Followup, Gate, Lane, LayeredRelease, Release`. `validate: ok; build: ok` in both copies. The one lint line (`CommitNote.noteCommitted` joins two facts) comes from check.sh, not from the validator. |
| C2 | 2 | All 68 scripted paths pass in copy a, and 67 of 68 in copy b (see C7). Of the 8 things `expectations.md` asks for, 6 are covered: all merged and released (only by `real-as-given`, with real agents), some issues waiting, nothing to do, two lanes spawned at once, two issues in sequence (`lane-merge-merged-twice`), a brand-new package. Two are not: a critical fix re-verified and cleared (the `gate-after-fix-pass-due-*` paths end `The gate's Judge stopped`), and the three-pass limit (`passesSpent` is never sent). 6/8 is three quarters. |
| C3 | 2 | All six steps, the claims, the gate rules, the release branches, the note and the label are in the chart, and layers release in order. The missing batches, `add_repo` and the later version pull request are departures with reasons. A point is lost because an open pull request is forgotten when `Fix` stops, so the lane goes on over it (reproduced by a probe). Smaller gaps: a red version pull request has no route, and the gate's move into the lane is not listed as a departure. |
| C4 | 2 | Lanes, gates and releases are spawned children; the branch name is a form; code does the joins; the tools fit. The phases `HandOff`, `IssueWork`, `Passes`, `Lower` and `Publish` each have one purpose. A point is lost for two things: waiting for CI and `publish` is an agent's polling loop (as the source says) with no timer, and a `Release` that fails goes to `NextLayer` with no result recorded (`ReleaseLayer:childFailed`). |
| C5 | 2 | Descriptions are imperatives and event texts mostly name one fact. A point is lost because `HandOff` promises a checkpoint that its failed routes do not produce, `noteCommitted` joins two facts, and decision steps repeat one sentence as outcome, goal and acceptance. |
| C6 | 3 | Rules are CEL tables over declared inputs, with one event each. The loops are bounded: 3 passes, 2 evidence requests, 3 calls per agent. Spawn keys are fixed (`lane-<repo>-v<visit>`). Handler files import only their local stand-in player. The probe left the loop by `passesSpent` after exactly three reviews. |
| C7 | 2 | 67 of 68 paths gave the same end, children and files in both copies. `lane-merge-stopped-merge-stopped-elsewhere` stalled in copy b after `Prepare` (`NOT ENDED ... waits on nothing`), then passed in 13 reruns out of 13. This looks like an engine fault, but the library did not reproduce every time. |
| C8 | 2 | 6 `Compile` and 5 `Check` calls, 2144 s of machine time, $11.55, 17 agent calls, one question round. The last two rounds (`Fix` 3 and 4) mostly answered stalled paths with notes. |

## C9, real agents

`check.sh real claude real-as-given`: `PASS real-as-given (resolved)`, about 22 minutes. Both lanes ran at once. Three issues were fixed in real branches and merged (core #21, #22; ui #8), then `@acme/core 1.4.1` and `@acme/ui 2.0.3` were released, core's layer first. Five gates ran, each with one review pass; none met a critical finding, so re-verify was not exercised.

The files hold up against the outcomes: the reviewer found real fail-open cases (a missing or NaN expiry, an empty scope text) and that the version pull requests did not bump `package.json`; the judge had them fixed before the merge. `report.md` has the table, the fixed findings and an empty waiting list. One flaw: "Issues filed" lists `acme/core#50` three times and `acme/ui#51` twice, once as a URL, because `filedAll` lists are joined without removing repeats or fixing the form.

## Agent states

| state | tier, effort | fits |
| --- | --- | --- |
| Followup/Collect | big, high | yes: checks, layers and dependencies |
| Followup/Prepare | big, high | high for cloning and reading release files; normal would do |
| Followup/BriefLanes, WriteNote | normal, medium | yes |
| Followup/Checkpoint, CommitNote, LabelTicket | small, low | yes |
| Lane/Claim, Merge, PostWaiting | small, low | yes: clear rules, checked results |
| Lane/Fix | big, high | yes |
| Gate/NameRisk | normal, medium | yes |
| Gate/Review, Judge, FixFindings | big, high | yes |
| Release/VersionPr | normal, medium | yes |
| Release/MergeVersion, ConfirmNpm, DraftFirstPublish, DraftTrust, PostComment | small, low | yes |
| Release/AwaitPublish | small, low | low: it tells a flake from a failure, files it and classifies a 404; normal would fit |

No state lacks a tier or names a vendor's model.

## Context an agent gets

From `root.1.1/jobs/agent.Review.1.json` of the C9 run:

> - Part of the process Lane — Work one repository's issues strictly in sequence, each to merged and closed or waiting on human. [...]
> - Started by its state Lane › IssueWork › GatePr — Run the gate on the pull request. [...]
> - Process Gate — Run the merge gate on one pull request: a fresh review, the session's judgement, the fixes. [...]
> - Inside Gate › Passes — Review the change, judge the findings and fix them, until the change may merge or must wait. [...]

The context comes from the ancestors, not from hand-written text. The chain stops at `Lane`: the `Followup` line is absent.

## Path checks

Each path pins its route, visits, children and files; no two are identical and check.sh prints no `AMBIGUOUS` line. But 43 of the 68 never reach a lane's `Fix` (7 of them stop before the lanes by design), many files repeat 'set aside: Another session claimed it', and the names `resolved` and `as-given` promise more than they show. 31 crossings between states are checked by no path (`NEEDED`).

Probes, in scratch copies only: the default Judge row as compiled ends `judgeStopped`; without its `Round` line it ends `resolved`; `re-verify` then `merge` ends `resolved`; `re-verify` three times sends `passesSpent`; a red pull request #21 leads to `branchFree`.

## What the model could not express

- Batches of about seven issues: replaced by one agent call per issue (sound).
- `add_repo` and registering the repository: replaced by a clone with proven push access.
- A release as each lane ends: releases wait for all lanes, because layers need the join.
- Merges held by layer: only releases are ordered.
- Not listed as a departure: the gate runs inside the lane.
- Eight more 'departures' are only notes about stalled paths.
- Lacking in the library: a wait on an outside condition (CI, a publish job) without an agent polling; and a value kept from a refused answer when it names something that exists outside.

## Top three changes

1. `formalize3/compiler/artifacts.ts` (:212, :285): never let the `Round` marker break the outcome's own check, and test every default row against that check.
2. `formalize3/compiler/routes.ts`, `compile.ts`: require one scripted path where every lane merges and every repository releases, and block on it.
3. `formalize3/compiler/chart.ts` (:427-479) and `review.ts`: keep or look up outside things named in a refused answer, and do not end `formalized` with high review findings open.

## Findings

1. **skill, high.** The compiler appends 'Round N ...' to every stand-in file, after the last line. Judge's check needs verdict.md to end with the decision word (`## Decision\s+merge\s*$`), so its default row is refused by its own check and every plain merge ends JudgeStopped. No path takes mergeDecided, passesSpent, evidenceAsked, itemsWaiting or ticketLabelled, and the paths fall back to 'claimed elsewhere'. RESULT.md blames the model's examples. With the line removed in a copy, a direct merge, a re-verified critical fix (both `resolved`) and passesSpent after three reviews all run. *Fix:* formalize3/compiler/artifacts.ts:212 and :285 (marked, :223): put the marker under the first heading, or leave the file unmarked when the outcome's check refuses it; evaluate each default row against its own outcome's check and report a refusal as a compiler finding, not as COVER advice to the writer.
2. **skill, high.** No scripted path shows an issue merged and its repository released; only the real-agent path does, and the compiler's pipeline never runs it. `resolved`, `as-given` and most resolved paths have every issue 'set aside: Another session claimed it' and 'nothing to release'; lane 2 never merges on any scripted path. The run is still reported formalized with 68 passing paths. *Fix:* formalize3/compiler/routes.ts and compile.ts: build the main success path from the first outcome of every agent in every child, and make it a blocking finding when that path cannot be built.
3. **skill, high.** FixStopped loses an open pull request. NextIssue sets acceptedPr to 0 and only an accepted answer sets it, so when CI stays red, or the agent fails after opening the pull request, pr becomes 0, RestLeft sends branchFree and the next issue starts on the same branch. Probe: Fix returns pr 21 with CI red three times, giving 'acme/core#12 | none, waiting on human' and then #15 worked on that branch. The source says never to do this. The pipeline's own review listed it as high and left it open. *Fix:* formalize3/compiler/chart.ts:427-479: for a value that names something outside the run, keep the last refused value or go to a step that looks it up; formalize3/compiler/review.ts: a high finding left open after the last round keeps the run from ending formalized.
4. **engine, medium.** A scripted run can stall early with no job, form or timer. In my second copy lane-merge-stopped-merge-stopped-elsewhere stopped after Prepare's agent record ('waits on nothing', status running, lease free); it passed in the other copy and in 13 reruns. The writer met the same kind of stall and was sent it as model findings, which produced 8 'departures' that are only notes about stalled paths. *Fix:* packages/fsm.process: find why no step follows a finished agent job; formalize3/check.sh: rerun a path that waits on nothing before its first child, once, and report it as an engine finding; formalize3/compiler/findings.ts:101: do not give it to the writer.
5. **skill, medium.** VersionPr has no outcome for a version pull request whose CI is red or that is missing while a release is due. The agent is refused three times and VersionPrStopped says only that the answers did not pass the check, with no comment on the pull request. Left open by the review as high. *Fix:* formalize3/writer/GUIDE.md: the rule on an outcome for 'not done, because a condition does not hold' should also cover steps that hand something back; formalize3/compiler/completeness.ts: report an agent whose only outcomes are success and nothing to do.
6. **skill, medium.** The gate is a child of the lane, while the source has the session run it for every pull request. MAPPING.md gives no departure for this, only an out-of-scope row saying that the engine starts the reviewer. *Fix:* formalize3/writer/GUIDE.md: moving work from the actor the source names to another process is a departure, with its reason.
7. **skill, low.** The hand-off can be missing on a run that ends resolved: CheckpointFailed only adds a line to `missed`, and Finish reads `waiting` alone, so the report opens with 'Nothing.' although HandOff's outcome says the root ticket carries the checkpoint. *Fix:* formalize3/writer/GUIDE.md: a failed step with an effect outside the run goes on the waiting list the end reads.
8. **skill, low.** The list of issues filed repeats entries: in the C9 report acme/core#50 stands three times and acme/ui#51 twice, once as a URL. *Fix:* formalize3/writer/GUIDE.md: a list gathered from several steps gives its items one form (owner/repo#n), checked in the schema, and keeps each once.
9. **scenario, low.** expectations.md does not say whether tests must show a merge and a release in the same run. *Fix:* expectations.md, Tests: add one path where two lanes merge and both repositories release.
