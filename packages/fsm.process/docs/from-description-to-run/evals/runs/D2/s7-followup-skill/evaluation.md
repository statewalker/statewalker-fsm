# Evaluation: s7-followup-skill, D2 (alternative D, the compiler)

Total **17 / 24**. C9: **fail**. The chart handles most of the hard cases when they are tried; the generated paths try almost none of them.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`, `validate --strict` and `build` are clean on a fresh copy: `valid: Followup, Gate, Lane`. Recompiling `model.json` gives byte-identical `processes/` and `paths/`. |
| C2 | 0 | All 13 scripted paths pass, but they cover about 3 of the 10 expected cases, below half: merged and released with one lane, nothing to do, and an agent failing. Missing: two lanes, two issues in sequence, a re-verified critical fix, the three-pass limit, a brand-new package, a child failing. `waiting-on-human` is synthetic: it collects no issue, then reports one. |
| C3 | 2 | Every stage of the source is in the chart, and the batch split and layer order are reasoned departures. One omission: `Lane/Work` cannot end waiting on human (`processes/Lane/process.fsm.json:656` is its only outcome). The gate moved from the parent to the lane without a reason in `MAPPING.md`. |
| C4 | 1 | Right primitives in outline: a person's form, table decisions, spawned lanes, bounded loops, agents with stand-ins. Major gaps: a lane whose agent fails ends the run `childFailed` and loses the other lane's result; four steps are over-tiered; 12 prompts name a parameter their process lacks; the code-writing steps have no `Write`. There are no composites, although the release steps and the hand-off steps each share data. |
| C5 | 2 | Descriptions are imperatives and most outcomes can be checked. But `gateHeld` ("The gate left the pull request open, waiting on a human") also fires when the gate ended `checkFailed`, and `resolved` can be reached with a held pull request in `results.md`. |
| C6 | 3 | Event tables only, pure over their declared data. Spawn keys carry the visit, writes are idempotent, `verifyRounds` stops at 2 re-verifications, and agent rounds stop at 3. |
| C7 | 3 | Copies a and b: the same end, instance count, instance files and shared files on all 13 paths. |
| C8 | 3 | 2 `compile.ts --check` runs, 5 `check.sh` runs, 8.2 minutes of machine time (506 s less 16 s for the expert), $3.65, no dead end. |

## C9: real agent

**Fail.** `paths/real-resolved.json` was expected to end `resolved`. It ended `failed` at `Followup/PostCheckpoint`: "the agent produced none of its declared outputs".

- **First run, not counted:** `check.sh` quit it while `Lane/Work` was still working (finding 7). The result comes from a second run with that one line corrected on a scratch copy.
- **Lane and gate:** `Work` committed a real fix with tests (`8cac29a`) but could not push, as the fake repository has no remote. It handed back PR #31 at the fake's head `4f2a9c1d` and said so in `risk`. The reviewer and judge refused the merge, and `Hold` posted the steps. The version pull request was held too. `findings.md`, `verdict.md` and `checkpoint.md` meet their outcomes.
- **Loop:** one real loop ran. `Review` in the version gate was sent back once for its missing `reviewedSha` or heading, and passed on the second call.
- **The end:** the fake `gh` returned a URL on `acme/widgets#12` for a comment on `acme/research#7`. The agent saw that nothing had been posted and returned no output.
- **Cause:** mainly the fakes, which cannot reach `resolved` with honest agents. The chart shares the fault: one failed posting ends the run with no `report.md`, although `checkpoint.md` already listed seven things waiting on the human.

## Paths added by the evaluator

Run on a scratch copy with extra stand-in rows; they do not count for C2.

| path | result |
| --- | --- |
| x-two-lanes: two lanes, one with two issues | resolved, as expected |
| x-critical: one critical fix, re-verified | resolved, as expected |
| x-three-given: three passes, another branch given | waitingOnHuman, as expected |
| x-three-declined: three passes, no branch | waitingOnHuman; the rest marked not started |
| x-new-package | waitingOnHuman, as expected |
| x-404 | waitingOnHuman, as expected |
| x-gate-check-failed | waitingOnHuman, but the lane reports a hold nobody posted |
| x-gate-failed | waitingOnHuman; reported as a lane stopped without results |
| x-lane-failed | **childFailed**, waitingOnHuman expected; no report |
| y-held-unreported: checkpoint omits a held PR | **resolved**, waitingOnHuman expected |

## Agent states

| states | tier / effort | judgement |
| --- | --- | --- |
| Followup/Collect | big / high | high for triage and ordering; acceptable |
| Followup/Prepare | big / high | too high: extraction |
| Followup/BriefLanes | big / high | too high: writing from a template and data |
| Followup/DraftCheckpoint | big / high | too high: a table from results.md |
| Followup/DraftNote | big / high | too high: normal / medium |
| Followup/PostCheckpoint, CommitNote, MarkTicket | small / low | fits |
| Lane/Work | big / high | fits |
| Lane/Merge, FindVersion, AskFirstPublish, MergeVersion, ConfirmPublish, AskTrust | small / low | fits |
| Gate/Review, Judge, FixForMerge, FixCritical | big / high | fits |
| Gate/Hold | small / low | fits |

"Where this state sits", from the real run's `agent.Review.1.json` (shortened to the main lines):

> - Part of the process Lane — Work one repository's issues strictly in sequence, each through the gate, then release the repository. Expected outcome: lanes/<repository>.md in the shared data holds each issue's result, the gate records, the release and what waits on a human.
> - Started by its state Lane › GateIssue — Run the gate on the issue's pull request. Expected outcome: The gate's record is in the shared data, passed or held.
>   - variable `issue` = "acme/widgets#12" — The issue being worked, owner/repo#n.
> - Process Gate — Run the merge gate on one pull request: a fresh review, a judged verdict, its fixes. Expected outcome: gate/<key>.md in the shared data holds the record with the approved head SHA, or what the human must do.

The context is generated from the ancestors, which is right. Every agent sits directly under its process, so no phase adds context.

## Path checks

- `check.sh` prints no `AMBIGUOUS` line: `route` and `visits` tell the paths apart.
- The `files` checks are close to vacuous: they pin headings the handlers always write. `Blocked on you` appears whether or not anything is blocked.
- `paths-needed` reports 38 of 45 data hand-offs unchecked. None of the paths checks a pull request number, a row, a gate record or a release line.
- `run-lanes-lanes-done` and `post-checkpoint-checkpointed` are described as loops "back"; neither is a loop.

## What the model could not express

Recorded departures:

- layer order between parallel lanes (lower layers merge and release first);
- a review bound read from `docs/process/merging.md`;
- splitting a lane into batches (not needed here);
- `add_repo`, which stays prompt text.

Not recorded:

- a child's failed check as distinct from its business end (`spawn.missing` takes both);
- a fake whose answers follow what the agent did (the pushed head, the pull request asked for).

## Top three changes

1. `alternatives/D-compiler/compiler/artifacts.ts`: generate child and grandchild paths from a route that spawns, with several items.
2. `alternatives/D-compiler/model.schema.json`, with `compiler/model.ts` and `chart.ts`: separate a child's failed check from its business ends, and require a route for a failing item.
3. `alternatives/D-compiler/writer/GUIDE.md`: give every agent step the blocked outcome the source names, check a deciding value against its data, and set tiers per step.

## Findings

1. **skill, high.** Compiler D: no generated path enters any branch of a child. The base for child paths is the shortest success route, which here is Collect:noneReady (no lanes, no spawn), so childCovering is never called. All of the scenario's required tests are missing: two lanes, two issues in sequence, a re-verified critical fix, the three-pass limit, a brand-new package. RESULT.md itself reports Gate 23 of 26 and Lane 36 of 50 pairs unproved, yet says 'Verified'. Path waiting-on-human collects no issue ('closed already') and still reports 'review acme/widgets#31'.

   Fix: alternatives/D-compiler/compiler/artifacts.ts generatePaths: pick as `happy` a success route that takes the spawn's join. Tried on a copy: 16 paths instead of 13, adding a lane with nothing to release and one with the 404; all three new paths pass. Then also: recurse into grandchildren (Gate under Lane), let childCovering take `missing` edges and non-first agent outcomes, and generate one path with two items and one with a two-element list. alternatives/D-compiler/check.sh / compile.ts --report: do not print 'Verified' while a child's branches are unproved.

2. **skill, high.** Compiler D: a crashed or malformed child is reported as a business result, or loses its siblings. (1) A Gate ending checkFailed matches spawn.missing, so GateIssue sends gateHeld and the lane records 'open, waiting on human' with no comment posted and no steps (evaluator path x-gate-check-failed). (2) A Lane whose agent fails ends the whole run childFailed: no results.md, no report, and the other lane's result is lost (x-lane-failed), against the model's own assumption that 'the hand-off goes on'. (3) In the real run a failed PostCheckpoint ended the run before Report, so the human got no report. model.ts:205 forces every unlisted end, checkFailed included, into the one `missing` event.

   Fix: alternatives/D-compiler/model.schema.json and compiler/model.ts, chart.ts: let `missing` list the ends it covers and give engine ends (checkFailed, childFailed) an event of their own; make --check report a spawn over several items whose childFailed is unrouted. alternatives/D-compiler/writer/GUIDE.md: a failing item is reported with its siblings' results, never as the child's business end; the final report does not depend on a posting step succeeding.

3. **skill, high.** Compiler D: Lane/Work has one outcome, workHandedBack (CI green). The source says each issue ends 'merged and closed, or waiting on human'. In the real run the lane could not push (no remote), so it returned workHandedBack for PR #31 while saying in `risk` 'DO NOT MERGE ... NOT the lane's commit'. Without that note, the only exits are checkFailed or failed.

   Fix: alternatives/D-compiler/writer/GUIDE.md, agent outcomes: when the source names a blocked state for the item (waiting on human), every agent step that can meet it gets that outcome, with the steps for the human in a cell.

4. **skill, medium.** Compiler D: nothing ties `waiting` to the lanes' results. With a held pull request in results.md and the checkpoint agent returning waiting [], the run ends resolved and the report says 'Blocked on you: Nothing.' (evaluator path y-held-unreported). DraftCheckpoint's check compares the agent's answer only with itself.

   Fix: alternatives/D-compiler/writer/GUIDE.md: a value that decides an end is checked against the data it summarises (here: results.md contains 'waiting on human' implies waiting is non-empty), or composed by a write step from the children's results.

5. **skill, medium.** Compiler D: tiers come from the role, so all of the session's non-posting steps are big/high: Prepare (reading release mechanics), BriefLanes and DraftCheckpoint (filling a table from results.md) should be normal/medium or lower.

   Fix: alternatives/D-compiler/writer/GUIDE.md: set tier and effort per step where a role does unlike work. alternatives/D-compiler/compiler/model.ts --check: warn when a big/high role covers steps whose writes are only extraction or a table.

6. **skill, medium.** Compiler D: 12 Lane and Gate prompts say gh works 'on the resource the start parameter `reposDir` names', but neither process has that parameter. Work, FixForMerge and FixCritical write tests first and have no Write tool; Work has no Read either.

   Fix: alternatives/D-compiler/compiler/artifacts.ts promptOf (line 39): name the parameter only when paramOf(p, ...) exists. alternatives/D-compiler/compiler/chart.ts toolsOf: give a step with Edit also Read and Write.

7. **skill, medium.** The skill's check.sh can stop a live real-agent run. The first C9 run was quit while Lane/Work was still working ('waits on nothing'): trace.mjs `waits` treats only pending, blocked and running jobs as active, but an agent job without a handle is recorded as `started` (packages/fsm.process/src/core/jobs.ts:405). With `started` added on a copy, the run went on.

   Fix: .claude/skills/fsm-process-from-description/scripts/trace.mjs:282: add "started" to the list of active job statuses.

8. **skill, medium.** Compiler D: the fakes cannot carry a real run to `resolved`. The repository has no git remote, `gh` returns a fixed head (4f2a9c1d) the agent never made, `pr view 40` answers for PR 31, and '.*' answers 'ok' to anything. The real agents noticed and refused to merge, and PostCheckpoint then failed because a comment on acme/research#7 came back with a URL on acme/widgets#12.

   Fix: alternatives/D-compiler/compiler/artifacts.ts fixtures: make a bare `origin` for each fake repository. alternatives/D-compiler/model.schema.json: let a response take the real branch head and the number asked for; alternatives/D-compiler/writer/GUIDE.md: no catch-all 'ok' response.

9. **skill, low.** Compiler D: the source has the session run the gate; the model has the lane spawn it. That is a sound choice, but MAPPING.md gives no reason. RESULT.md also lists path mark-ticket-revised, which was dropped, so label-the-ticket (AnyWaiting:ticketWaits) is untested.

   Fix: alternatives/D-compiler/writer/GUIDE.md: moving work to another process than the source's is a departure with a why. alternatives/D-compiler/compiler/compile.ts:167: list the kept paths only, and dropped ones as gaps.

10. **scenario, low.** Expectations name five tests but give no way to tell a chart that handles them from one that tests them. Eight of the evaluator's nine added paths ended as expected, though C2 can only score the session's own.

   Fix: criteria.md C2: ask the evaluator to report beside the score which missing paths the chart handles when they are added.

There are no `FRICTION:` lines: this folder has no session log of that kind.
