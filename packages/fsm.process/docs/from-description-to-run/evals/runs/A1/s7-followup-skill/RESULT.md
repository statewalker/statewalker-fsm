# RESULT: Follow-up (skill v20, session A1)

The follow-up skill as three processes, with no code: `FollowUp` (the session), `Lane` (one repository's issues, one child per repository), `Gate` (the merge gate of one pull request, used by both). 35 leaves, 18 of them agent states, one form.

## Checks

From `logs/check/summary.txt` and `logs/15-check.txt`:

- `validate --strict`: ok; build: ok; mapping lint: no line; routes: ok.
- cases: 17 findings; dataflow: 15 findings. All contested below, so the lines `cases: ok` and `dataflow: ok` that step 5 asks for were **not** reached.
- proof: FollowUp 6/6 ends, Gate 2/2, Lane 1/1.
- `PASS smoke (waitingOnHuman)`.

Counts: `validate` runs 5, `check.sh` runs 11 (1 `--mapping`, 1 `--static`, 4 full, 2 dry runs of the real path, 3 with the real agent).

### Proof per end (`logs/check/proof.md`)

- FollowUp `nothingToDo`: Collect:nothingToDo
- FollowUp `failed`: Collect:failed (engine)
- FollowUp `checkFailed`: Collect:collected → Claim:revise → Claim:checkFailed
- FollowUp `childFailed`: Collect → Claim → Prepare → Brief → Lanes:childFailed (engine)
- FollowUp `waitingOnHuman`, `completed`: Collect → Claim → Prepare → Brief → Lanes → Gather → NextRelease:allReleased → ComposeProgress:untracked → Report
- Gate `cleared`, `waiting`: NameRisk:failed → Park:parked → RecordGate
- Lane `handedBack`: NextIssue:handBack → HandBack

The proof given for Gate's `cleared` is not a route a run can take: after `Park` the decision is never `merge`. The real route (`Judge:merge` or `AfterFix:mergeNow`, then `RecordGate:cleared`) is taken by the smoke run and the real runs.

Sequence diagram: `logs/check/sequence.md` (Mermaid; linked, not copied here).

## The smoke run

`paths/smoke.json` is my own: the generated path had no answer for the child's form, and asked for a route the stand-ins do not take. It passes through all 35 leaves: all 19 of the root, and in the children through a critical finding fixed and re-verified, a high finding fixed and merged, a critical finding still open after three passes, a reproduction asked for, another branch asked of the human, a release served and a first publish left to the human. Not run by it: `Collect` and `Claim` `nothingToDo`, `Publish` `untrusted` and `unserved`, `stuck`, `refused`, `cannotFix`, `keptBlocked`, and every agent breakdown. Layer 2 and `cases.json` cover the rules of these.

## The real run (step 5b)

`paths/real-queue.json`: root ticket `acme/plans#7` with two follow-ups, one a real bug, one a duplicate.

| run | log | result |
| --- | --- | --- |
| dry run (stand-ins) | `logs/07-…`, `logs/09-…` | end `completed` and the route as expected; `FAIL` only on the checks of the host's log, which stand-ins do not write |
| 1 | `logs/08-check-real.txt` | `NOT ENDED`: `check.sh` killed the reviewer at work (first item of "Skill problems"). It showed one fault of the process: `Claim` was not told the session branch and named one it made up. Fixed |
| 2 | `logs/12-check-real.txt`, `logs/12b-…` | `PASS (completed)`. It showed a second fault: issues the coordinator filed at the gate did not reach the list of issues filed. Fixed (`filed`) |
| 3, on the final library | `logs/16-check-real.txt`, `logs/check/summary-claude-real-queue.txt` | `PASS (completed)`, 15 agent calls, no output sent back |

What run 3 left, read in the fake's record and in `report.md`:

- `acme/queue#4` claimed on `followup-session`, fixed in pull request #6, gated, merged at exactly the commit reviewed (`--match-head-commit`), its record posted before the merge, then closed. `acme/queue#5` set aside as a duplicate and left untouched.
- Version pull request #8 gated the same way and merged; `@acme/queue@1.0.1` confirmed with `npm view`.
- The progress comment posted on the root ticket; no note, since the issues hold what is left; no label, since nothing waits on a human.
- Three issues filed (#7, #9, #10), all in the report.

No loop was taken: neither gate had anything to fix. In run 2 the reviewer had tested the fix through the packed and installed package, as its brief asks.

Where it differed from the stand-ins: the real reviewers found faults **in the fake**. Its `ci.yml` could not open a version pull request or publish with a trusted publisher on the real GitHub, while the fake host does both. They judged these out of scope and filed them, rightly. I left the fake as it is, so its release succeeds where that workflow would really have failed. No agent output mentions the fake's own code or state.

Not run by a real agent: `AskHuman`, `Fix`, `FlagTicket`, `Park`, `PostNote`, `WriteNote`. No route of this path needs them, so a comment on npm steps, a fix after a finding, the ticket's label and the committed handoff note were only seen with stand-ins.

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| the project's documents, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked by the source, not given) | `fixtures/plans/docs/`, `fixtures/briefs/`: short versions written from what the source says of them. The rubric's classes a, c, b, d, e follow the source where it names them; a, and the meaning of the severities, are mine |
| GitHub (issues, pull requests, CI, the version bot, the publish job) | `fixtures/bin/gh`, over bare repositories `setup.sh` builds; CI runs the repository's own tests; a write naming no repository is refused |
| npm | `fixtures/bin/npm`: `view` answers from a small registry, `publish` and `trust` refuse, the rest is the real npm |

The fake was tested by a script of 24 commands (`logs/07b-dry-run-and-selftest.txt`).

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| lanes start "all at once", and "lower layers merge and release first" | lanes run in parallel; releases go in layer order, one after another. Merges between repositories are not ordered | step 3 is the more specific for starting; a release is where a lower layer matters |
| "bugs before features", and "an issue that another one builds on before that other one" | the prerequisite goes first even when it is a feature and the other a bug | the more specific rule; pinned in `cases.json` |
| a version pull request is gated "like any other", and has no issue | its Waiting on human comment goes on the pull request itself | nowhere else to put it |
| nothing about a declined branch question | the rest of the lane is logged as not started; what merged is still released | the work done stands without it |
| nothing about a list with no root ticket | no checkpoint, note or label; the report holds everything | there is no ticket to checkpoint |
| nothing about an agent that breaks down in a lane, a gate or a release | the issue or release is logged as waiting on human, and the others go on | "each one ends merged and closed, or waiting on human" |
| nothing about a breakdown while collecting, claiming or preparing | the run ends `failed` or `checkFailed`; claims already made stay in the tracker, named in `claims` | nothing was started that could be handed off |
| nothing about an issue someone claims in between | set aside, with the link of their claim | "it has no live claim" |
| "ask the reviewer to reproduce" with no limit | once per pass; then judge with the evidence there is | a loop with no person in it needs a bound |
| nothing about hung agents | each agent state times out after two hours, as a breakdown | see the first item under "Skill problems" |
| "add_repo", "register it" | a clone with push access | the cloud runtime's own steps |

Roles are the source's: human, coordinator ("you"), lane, reviewer. No question was put to an owner.

## Departures and narrowings

- The gate runs inside the `Lane` child, though the source gives it to the session: in the parent it would wait for every lane at the join. The coordinator's role is kept.
- "Split a lane of more than about seven issues": no batches. Each issue is worked by a fresh agent call, which removes the reason the source gives.
- Whether a finding was judged by the rubric, and whether a test came first, cannot be judged by a table. The tables check what the source makes checkable (new authority is class d, a fail-open finding is at least high, a critical finding is fixed, no merge without production-path evidence); the rest is in the prompts.
- An order of merges between repositories, as above.

## Contested findings

- `SET FAILS` and `GAP` on `NextRelease`, `ReleaseVerdict`, `LogRelease`, `IssueVerdict`, `LandIssue`, `LogIssue`, and `SET FAILS` on `Judge:merge`: the generator leaves out fields of an object variable (`release.repo`, `outcome.pr`) or gives it a value of the wrong type (`filed=""`). Those variables are always written whole, by one rule, on every route in. The hand cases of each event pass.
- `DECLINE` and `SET FAILS` on `AskBranch`: they need `log` absent. `AskBranch` follows `NextIssue:branchNeeded`, which needs `branchBlocked` and a position, and both only exist once an issue was logged. The hand case `declined` passes.
- `GAP` on `Lanes`, `GateIssue`, `GateRelease`: a child that is done with no end. A child always ends on an event, and every end of `Lane` and `Gate` is accepted.
- `FLOW UNSET` on `Report`, `RecordGate`, `HandBack`: these inputs are `"required": false` and each read is guarded by `has(...)`. The check does not see the guard.
- `FLOW UNSET` on `AskBranch`: the route it names, `NextIssue:branchNeeded` as the first step, cannot happen, as above.

## Skill problems

Every one is in `LOG.md` as FRICTION. The three that matter most:

1. `check.sh` stops a healthy real agent that logs nothing for six seconds, because `trace.mjs` does not know the engine's job status `started`. Worked around with the two-hour timeouts.
2. `cases: ok` and `dataflow: ok` cannot be reached by a process that keeps records in variables or guards optional reads, however right it is.
3. `chart.md` asks every state to declare what it writes; the validator refuses that (A2) for what an agent state's rules `set`.
