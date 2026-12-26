# RESULT: the `followup` skill as an FSM process library

Four processes, tables only: `Followup` (the session: collect, prepare, brief, rounds of lanes, releases, hand-off), `Lane` (one repository's issues in sequence), `Release` (one repository's version pull request) and `Gate` (review, judge, fix, re-verify), spawned by both.

## Checks

| check | result |
| --- | --- |
| `validate --strict` on its own | 2 runs: the first with only missing prompts, two D5 and one D1; the second `valid:` |
| `check.sh` | 12: 2 `--mapping`, 3 `--static`, 7 runs (5 scripted, 2 with the real agent) |
| last full scripted check (`logs/13-check.txt`) | `validate: ok; build: ok`, `routes: ok`, 8 paths of 8 PASS |
| rules | every event has a case, 57 hand cases hold; 18 findings left, contested below |
| data flow | 1 finding, contested below |
| proof per end | `Followup` 6/6, `Gate` 3/4, `Lane` 1/2, `Release` 2/3; the three missing ones are run (below) |

`logs/check/summary.txt` is the full scripted summary, `logs/check/sequence.md` the Mermaid diagram, `logs/check/summary-claude-real-parser.txt` the real run's.

## Ends and loops

| end or loop | how it is shown |
| --- | --- |
| `Followup` `waitingOnHuman` | `smoke`, `no-branch`, `stops`, and the real path |
| `Followup` `resolved` | `resolved` (an issue merged and released), `gen-resolved` |
| `Followup` `nothingNamed`, `checkFailed` | `gen-nothingNamed`, `gen-checkFailed` |
| `Followup` `failed`, `childFailed` | `proof.md` only: engine events with one route each |
| `Lane` `finished`, `blocked`; `Gate` `cleared`, `leftOpen`; `Release` `released`, `waitingOnHuman`, `nothingToRelease` | run as children in `smoke`, `resolved` and `stops` |
| `Gate` `failed`, `checkFailed` | `proof.md` only: the comment for the human could not be posted; the parent treats both as a pull request left open |
| re-verification, three passes | `smoke` (critical three times, then left open); the bound: cases on `Gate/Judge` |
| evidence asked of the reviewer | `evidence`; cases on `Gate/Judge` |
| merge after a fix | `evidence`, real run 1 |
| another branch name; the blocked name refused | `smoke` (asked twice), `no-branch` (declined) |
| rounds of lanes; a full batch | `smoke` (second round); the bound of 7: a case on `Lane/Next` |
| releases one after another | `smoke`, `stops` |

`smoke.json` was taken over: the generated one took the shortest route (every issue set aside) and started no lane. `resolved`, `no-branch`, `evidence` and `stops` are written by hand for the same reason: the generator cannot build an agent's list of lanes.

## Real agent

Path `real-parser`: the root ticket `acme/workspace#3`, whose comments link one open issue and one claimed by another session. Expected end `waitingOnHuman`: npm has no trusted publisher for the package. Two runs, both PASS, all their checks on the fake included.

| | run 1 (18:23–18:35, `logs/10-check-real.txt`) | run 2 (18:39–18:45, `logs/12-check-real.txt`) |
| --- | --- | --- |
| end | `waitingOnHuman` | `waitingOnHuman` |
| agent calls | 21 | 17 |
| gate on the issue's pull request | cleared, first pass | cleared, first pass |
| gate on the version pull request | critical, fixed, reviewed again; then a high finding, fixed; merged | cleared, first pass |
| release | the 404, `npm trust github` commented | the same |
| filed | 3 new issues, 2 duplicates recognized | 3 new issues, 1 duplicate recognized |
| report | `logs/real-1-report.md` | `logs/real-2-report.md` |

- **Loops in run 1**: the reviewer found that the version pull request released a change declared `major` as 1.4.1; the session judged it critical (rubric b and e), the lane made it 2.0.0; on the second pass a check added by that fix failed open, judged high and fixed.
- **What run 1 showed to be wrong**:
  - the fake: its release robot ignored `major`, and the seed repository had no `release.yml`. Both corrected.
  - the process: `Release` kept the versions read before the gate, so `AwaitPublish` asked npm for 1.4.1 after 2.0.0 was merged and the human was told of "the expected 1.4.1". `MergeVersion` now returns `packages` as merged, and its rule requires them.
  - the prompts: `AwaitPublish` waited for npm after a job that had failed; `<the fixed head>` in a record is now filled in by whoever merges.
- **Not shown again**: in run 2 the gate asked for no fix, so the corrected `packages` is shown by its rule case ("merged with a version the gate's fix changed"), not by a real agent.
- **Against the stand-in**: the stand-in's gate asks for evidence and a fix on the issue's pull request; the real reviewer reproduced the fix through the public entry point at once. `WriteNote` judged both times that the issues hold what is left.

## Owner's answers (`logs/owner-1.json`)

1. Lanes start and merge all at once; releases go one by one, lower layers first.
2. A feature a bug builds on goes before the bug.
3. When a lower layer's release waits on a human, higher layers are still released; the gate leaves open one that depends on the missing publish. The waiting releases reach the reviewer as `heldPublishes`.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "at most three passes" | three reviews in all, the first included | "still open after three passes" counts passes over the pull request |
| "Ask the reviewer to reproduce the fix" | that review counts as a pass | otherwise the loop has no bound |
| a lane or reviewer "stops … never by name", "background until-loop" | instructions in the prompts, not checked | no output shows them |
| nothing on a request naming no issue | end `nothingNamed` | nothing to hand off |
| nothing on an issue only a person can go on with, before any pull request | commented `Waiting on human`; the lane goes on with its next issue | only an open pull request blocks the branch |
| nothing on a refused merge | the pull request stays open and the lane stops | the reviewed head is no longer the head |
| "Ask the human for another branch name", no answer foreseen | declined: the lane's remaining issues wait on the human | each issue must end one of two ways |
| nothing on a publish job failing without a 404 | the human gets the steps | same end as the two causes the source names |
| a repository with nothing merged | not released | there is no new version |
| a check or agent that fails inside a lane, gate or release | that item is left for the human and the run goes on | the hand-off must still happen |
| a human's list without a root ticket | the report is the only checkpoint | there is no ticket to comment on |
| roles | "session" is the source's "you"; "lane", "reviewer", "human" are the source's | |

## Narrowings and departures

- **Trackers and hosts**: GitHub's `gh`, git and npm only, as the source's commands are.
- **The order inside a lane** (bugs first, dependencies, number) is asked by the prompt, not checked: whether one issue builds on another is a judgement about their texts, which no table can make. The order of layers and "exactly one lane or set aside" are checked.
- **A round waits for its slowest lane**: a blocked lane's question to the human, and a long lane's next batch, come when every lane of the round is back, since a parent reads its children's results after their join.
- **The gate runs inside the lane's child**, in the roles of session and reviewer, not in the parent (MAPPING.md, "Sentences moved").
- "register it" (the clone) is out of scope: only the source's runtime has such a register.

## Outside resources

| resource | fake |
| --- | --- |
| GitHub (`gh`) and its repositories | `fixtures/bin/gh` over `fixtures/.server/`: issues, claims, pull requests, checks that really run the tests, squash merges refused at another head, a release robot, a publish job. `setup.sh` builds the bare repositories, throwaway ones inside each run's home |
| npm | `fixtures/bin/npm`: `view` from a registry in which `@acme/parser` has no trusted publisher |
| `docs/process/{README,merging,prevention,handoffs}.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` | short stand-ins written from what the source says of them: **replace them with the real ones** (parameters `docs`, `laneBriefTemplate`, `reviewerBrief`) |

Switches: `registry.<package>.trusted` in `state.json` decides whether a publish gets the 404. The fake was checked once on its own: `logs/selftest-1.txt`.

## Contested findings

- `GAP`, `SET FAILS`, `DECLINE` on `Gather`, `RecordRelease`, `Lane/Verdict`, `Release/Verdict`, `AskBranch`, `Next`, `Work`, `Merge`: the generated cases feed the text `x` for a JSON file the state itself writes, or an issue or lane without its fields. No route does either. The hand cases with real data hold, and the paths run each rule.
- `FLOW UNSET … CommitNote: reads file handoff.md`: `noteWritten`, the only event leading there, requires `"handoff.md" in files`. The checker does not read that condition.
- proof of `Gate` `cleared`, `Lane` `finished`, `Release` `released`: the walker's limit (an agent state walks only with its stand-in rows, a hand case is not used). `resolved` runs all three.
- the shared checker's `CASE FAILS … event=absent` and its 4 `NO CASE` errors: it does not read a case's `"outputs"` key, which testing.md allows and the skill's own layer reads. Its `READ BEFORE WRITE` on `packages`, `mergeCommit`, `fixedSha`, `records`: the event leading there requires the first two, the others are optional inputs. Its `UNCHANGED OUTPUT … steps`: `Verdict` sets `steps` only on `pullLeftOpen`, which does not lead to `TellHuman`.

## Not shown by a real agent

`LeaveOpen` and `CommitNote` change an outside system and were run only with their stand-ins.
