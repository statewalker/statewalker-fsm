# Evaluation: s7-followup-skill, alternative C (iteration C2)

The evaluator reran everything on two fresh copies (`$E/a`, `$E/b`, where `E=/tmp/claude-0/s/123476035823/scratchpad/eval/C2/s7-followup-skill`), using a frozen copy of the skill's scripts (`$E/scripts`) and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: FollowUp, Gate, Lane, LaneWatch`, no warning. `cli validate --strict a/processes` gives the same. Build ok: `build.txt` lists the four bundle hashes. |
| C2 | 2 | Both generated paths pass on both copies (`PASS smoke-FollowUp-resolved (resolved)`, `PASS smoke-FollowUp-waitingOnHuman (waitingOnHuman)`, run with `CHECK_LAYERS=0`). The plain `check.sh` stops first with `LAYERS FAILED` on 11 RULE lines (see C6). Coverage of `expectations.md` is listed under the table. |
| C3 | 2 | `MAPPING.md` maps every step 1-6 sentence and the "Along the way" rules. Departures are declared with reasons: the batch-of-seven split (fine per the expectations), `notMerged`, `laneFree` and the 4 s poll. **-1**: the gate is a child spawned by `Lane` (`Lane/GatePullRequest`, `GateVersion`), while the source puts it in the parent ("which **you** run for every pull request, because lanes have no Agent tool"). MAPPING.md only marks that sentence "a reason; the split of roles stays" (Out of scope) and tags the Gate states with the `session` role. It never argues why the gate sits under the lane. |
| C4 | 2 | Good: the person's step is an ask (`Lane/AskBranchName`); decisions are tables; there is one `Lane` per repository, all at once (`RunLanes`), and one `Gate` per pull request; agent states have prompts, stand-ins and `Write` where they write files (StartLanes, HandOff). **Gaps:** the 60-minute CI and publish waits live inside agent calls, not timers (MAPPING "Departures"). The cross-lane landing order is a 4 s `after` poll (`Lane/process.fsm.json:898`, `:2243`), about 900 steps per hour against the engine's 10 000-step limit. Child results reach the parent only through shared files (`gates/<key>.json`, `lanes/<slug>.json`), not as declared outputs flowing up. The hierarchy is mostly flat: `Lane` has 12 leaves plus the `Release` composite, which does have a description, an outcome and declared `outputs` (release, releaseSteps, versions, versionPull, versionFixed) that its leaves write. Tiers are listed below. |
| C5 | 3 | Descriptions are imperatives ("Judge every finding by the rubric and decide: …"), and outcomes are checkable ("findings holds each finding with its judged severity, class and reason; recordRow and gateLine are the exact lines to post"). Each event names one fact ("A critical finding needs a fix and another pass."). MAPPING.md "Goals" gives each composite's outcome from its children. All seven expert answers are honoured (below). |
| C6 | 2 | There is no handler or trigger code, only tables; the only imports are the stand-in player's. Spawn keys are fixed (`slug(vars.issueRef)`, `params.slug + "-version"`). Loops are bounded: `maxPasses` (the waitingOnHuman rule is first at `pass >= maxPasses`), `rounds.max 3`, and one publish re-run. **-1**: the `recheck` loops in CheckLanding and CheckReleaseOrder have no bound and no deadline (RESULT.md: "A lost lane has no deadline"). The rules that parse `verdict.json`, `version-verdict.json` and `others.json` throw on a malformed file (`RULE SET FAILS … Expected property name`), and their `startsWith("{")` guard does not catch that. |
| C7 | 3 | Copies a and b end the same on both paths, with the same children (`children: {"Lane":2,"Gate":5}`) and the same 27 shared and instance files. The only differences are the copy's absolute path inside the snapshots and the timestamps (`diff` of `root.1/snapshot.json`: `checkout`, `docs`, `skillFolder`, `stamp`). |
| C8 | 1 | `logs/metrics.json`: wall 1683 s, expert wait 42 s, so **machine time 1641 s**; 10 calls, cost $7.77. RESULT.md: "The Designer ran the check script 7 times in all (4 on the first visit, 3 on the second)": 7 validate attempts. There is one send-back, Review→Design (calls 5→6; `reworkCalls: 3` counts Design, Check and Review again). 7 attempts is ≤ 10, so the score is 1. |
| C9 | fail | See below: stopped falsely by the check script while two real reviewers were working. |

Total: **18 / 24**.

## C2 coverage against expectations.md

| expected | covered by |
| --- | --- |
| end: all merged and released | **layers only**. static.txt lists the covering route `…HandOff:revise → HandOff:handedOff → ReportToHuman:resolved` and the rule case `FollowUp/ReportToHuman:resolved`. No path runs it. RESULT.md says so: "the check generates no path for it". |
| end: some waiting on human | path `smoke-FollowUp-waitingOnHuman` (PASS) |
| end: nothing to do | path `smoke-FollowUp-resolved` (PASS). It takes `PrepareRepositories:nothingToDo`, and only because the stand-in row is keyed on the path's name. `CollectIssues:nothingToDo` is covered by the layers only (route and rule case are in static.txt). |
| two lanes at once | waitingOnHuman path: `root.1`, `root.2` |
| a lane with ≥ 2 issues in sequence | `root.1: … MergePullRequest -merged-> NextIssue -issueLeft-> FixIssue …` (acme/core#12, #15) |
| critical finding fixed and re-verified | `root.1.1: … JudgeFindings -reverify-> ApplyFix -fixedToReverify-> ReviewPullRequest …`; `gates/acme-core-12.json` holds two records |
| three-pass limit → waiting on human | **not covered**. No path runs it. static.txt lists only FollowUp's covering routes. In `routes.json` the only Gate route to `JudgeFindings:waitingOnHuman` is a single pass (`ReviewPullRequest:reviewed → JudgeFindings:waitingOnHuman`), not three. |
| release with a brand-new package | `root.2: … CheckFirstPublish -brandNew-> CommentWaiting` |

That makes 7 of 8 covered (6 by paths, 1 by the layers), which is ≥ ¾, so C2 scores 2.

**The path checks themselves.** The two paths have different ends, so `check.sh` prints no AMBIGUOUS line. Still, the waitingOnHuman path pins only the top-level route and visits: no `children`, no child routes, no `files`. A run in which every gate merged at once and the waiting came from anywhere else would pass the same checks. `paths-needed: 76 crossings, 0 covered, 76 no path checks`.

## C4: agent states, tier and effort

The roots set the defaults: FollowUp normal/medium, Lane normal/medium, Gate normal/medium, LaneWatch small/low. An asterisk (*) marks an inherited value.

| state | tier / effort | fit |
| --- | --- | --- |
| FollowUp/CollectIssues | normal* / medium* | ok: checks plus ordering by rules |
| FollowUp/PrepareRepositories | small / low | ok: mechanical |
| FollowUp/StartLanes | normal* / medium* | ok: writing |
| FollowUp/HandOff | normal* / medium* | ok |
| FollowUp/HandOffSetAside | small / low | ok |
| Lane/FixIssue | big / high | ok: code across files |
| Lane/MergePullRequest, MarkWaiting, SettleMerged, MarkUnstarted | small / low | ok |
| Lane/Release/OpenVersionPullRequest | normal* / medium* | ok (small would also do) |
| Lane/Release/MergeVersion, AwaitPublish, RerunPublish, ConfirmVersions, CommentWaiting | small / low | ok |
| Gate/NameRisk | normal* / medium* | ok |
| Gate/ReviewPullRequest | big / high | ok: tries to break the change |
| Gate/JudgeFindings | normal* / medium* | ok: judging against rules |
| Gate/ApplyFix | big / high | ok |
| LaneWatch/CheckBlocker | small* / low* | ok |

No state sets a vendor `agent.model`, and none lacks a tier.

"Where this state sits", from the prompt of `b/.home/smoke-FollowUp-waitingOnHuman/runs/*/instances/root.1.1/jobs/agent.JudgeFindings.1.json`:

> - Part of the process Lane — Resolve one repository's issues strictly in sequence, then release the repository. Expected outcome: Each issue of the lane is merged and closed, or waiting on human with the exact steps; the repository is released, has nothing to release, or waits on a human; lanes/<slug>.json says which.
> - Started by its state Lane › GatePullRequest — Run the merge gate on the handed-back pull request. Expected outcome: The gate ended, its verdict in the run's shared data.
>   - variable `issueRef` = "acme/core#12" — The issue's reference.
>   - variable `notes` = [{"ref":"acme/core#12","note":"Risk to watch: revocation, a cold cache must not fail open."}] — Notes to the lane.
> - Process Gate — Run the merge gate on one pull request: review, judge, fix, re-verify. Expected outcome: gates/<key>.json holds the verdict: …

The agent gets its context from the ancestors' descriptions and inputs, with no hand-written text, which is good.

## C9: real agent

The run was `CHECK_LAYERS=0 CHECK_LIMIT=900 check.sh a claude smoke-FollowUp-waitingOnHuman`. There is no `real-*.json`; this path is the one through the gate loop. The check reported:

```
NOT ENDED  smoke-FollowUp-waitingOnHuman (expected waitingOnHuman; waits on nothing: root.2.1 Gate/ReviewPullRequest;root.2 Lane/GatePullRequest;root.1.1 Gate/ReviewPullRequest;root.1 Lane/GatePullRequest;FollowUp/RunLanes)
```

`inspect --history` shows the real agents ended `collected`, `prepared` and `briefed`. Two lanes started, both `FixIssue` calls ended `handedBack`, both `NameRisk` calls ended `riskNamed`, and both reviewers were still working: their last progress was at 18:21:29 and the check stopped at 18:21:37, about 3 minutes after the start, well inside the limit. The jobs were `"status":"started"`, which `trace.mjs` waits() does not count as live (it checks only pending, blocked and running). **The fail is the check script's, not the library's.**

What the agents wrote matches the outcomes:
- `lanes`: core (layer 0: #12 bug, #15 feature), then app (layer 1: #7, needs core#12).
- `setAside`: acme/app#9, "Duplicate of acme/app#7: its own comment says 'Same as acme/app#7.'"
- `claimed`: the three issues in lanes.
- `laneNotes`: a risk note for each issue.

## Expert answers

Every expert answer is honoured. RESULT.md's "Owner answers" table matches the chart.

| answer | where the chart honours it |
| --- | --- |
| q1 (start all lanes, land by layer) | `RunLanes`, `CheckLanding`/`CheckReleaseOrder` with `clear`/`lowerBlocked`/`recheck` |
| q2 (decline stops the lane; no deadline; unanswered goes on the list; a blocker merged meanwhile continues) | `AskBranchName`, `LaneWatch`, `SettleMerged`, `MarkUnstarted` |
| q3 (release after an early stop) | `AnyMerged` after `MarkUnstarted` |
| q4 (one flake re-run; about 10 minutes for npm) | `AwaitPublish flaked` only while `reruns` is 0; `npmWaitMinutes` 10 |
| q5 (60 minutes; no green CI leads to waiting) | `ciWaitMinutes`; `ciNotGreen` routes |
| q6 (a reproduction counts as a pass) | `reproduce` raises `pass` |
| q7 (no root ticket) | the `HandOff` rules check empty URL and label |

None was overridden.

## Findings

There are no `FRICTION:` lines: the run has no LOG.md. The evidence is the commands above.

1. **skill, high: `trace.mjs` treats a started agent job as idle.** The C9 run was stopped as "waits on nothing" while two reviewers were working. Fix: in `.claude/skills/fsm-process-from-description/scripts/trace.mjs` waits() (~l. 276), skip only terminal job statuses (done, failed, cancelled) instead of keeping a fixed list of live ones, and add a test in `scripts/test`.
2. **skill (alternative C's generator), high: the generated paths miss most of what matters.** Only 2 of 13 FollowUp covering routes and no child-process route have a path. The all-merged end, the three-pass limit and the whole branch-name loop never run, and the "resolved" path relies on a stand-in row keyed on `$CHECK_PATH`. Fix in `alternatives/C-roles/tools/static.mjs` (~l. 264-284):
   - splice revise self-loops out before the failure filter;
   - generate top-level paths that drive each child covering route (Gate: three critical passes leading to waitingOnHuman), with `children` checks;
   - refuse stand-in rows keyed on `path`.
3. **skill, medium: `cases.mjs` blocks `check.sh` on findings that are not faults.** These are NO CASE for `after` events, GAP on timer-armed waits, and malformed-JSON cases for files only an upstream state writes. As a result the skill's own check never runs a path on this library. Fix: in `scripts/cases.mjs`, exempt timer-sent events and timer-armed leaves, and generate malformed contents only for files from people or outside sources.
4. **skill, medium: the path checks are thin.** They pin no children, child routes or shared files. Fix: the `static.mjs` path writer should add `children`, child routes, and `files` for `lanes/*.json` and `gates/*.json`.
5. **engine, low:** `parse()` in a rule's `set` throws on a malformed file. Fix: add a `tryParse(text, fallback)`, or catch parse errors under `has()`.
6. **scenario, low:** the "nothing to do" end is not said to be allowed to share the success end. Fix: say so in `expectations.md`.

## Top three changes to alternative C

1. **`alternatives/C-roles/tools/static.mjs`:** generate paths for the routes of spawned processes and for revise-free versions of the routes to every end, and pin `children` and child routes. That alone would have run the all-merged end, the three-pass limit and the branch-name loop (C2 to 3).
2. **`alternatives/C-roles/processes/Roles/prompts/Design.md`:** require that each path be told apart by a start parameter or fixture, never by a stand-in `when: {path: …}`. Require a reasoned MAPPING.md row whenever the source places a step under a different owner than the chart does (here, the gate run by the session rather than the lane). That would have fixed the C3 point and made the 'resolved' path honest.
3. **`alternatives/C-roles/processes/Roles/prompts/Review.md` (and `tools/check-c.sh`):** make an unbounded timer poll a hard finding unless it has a deadline or a bound (here, the 4 s `recheck` with no deadline, about 900 steps per hour). Also make check-c.sh run the real-agent smoke once, with the started-job fix, before Report. That would have caught both the C6 loop and the C9 failure inside the run.
