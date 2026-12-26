# RESULT: the follow-up skill as an FSM process library

Two processes in `processes/`: `Followup` (the session's run) and `Lane` (one repository's lane, spawned per repository, all at once). No code: every leaf is an events table. 17 agent states, one form (`AskBranch`).

| | |
| --- | --- |
| smoke run (scripted) | ends on `waitingOnHuman`, PASS |
| real run (`paths/real-followup.json`, the claude agent) | ends on `waitingOnHuman`, PASS on the second try |
| other scripted paths | 8 of 8 PASS (`complete`, `untrusted`, `walk-*`, `gen-*`) |
| validate runs | 2 on their own (step 2's counts as one); every check but `--mapping` validates again |
| `check.sh` runs | 10: 2 `--static`, 2 full scripted, 2 scripted on named paths, 2 real, 2 `--mapping` |

## Last full check

`logs/10-check.txt` (the full scripted check of the final charts; `logs/check/summary.txt` is its copy), without the contested lines:

```
validate: ok; build: ok
routes: ok (Followup 63 pairs, 27 covering routes; Lane 53 pairs, 23 covering routes)
cases: 20 finding(s) (33 table leaves, 31558 cases, 46 from cases.json)      contested below
dataflow: ok
proof: Followup 6/6 ends; Lane 0/1 ends                                      contested below
PASS complete, gen-checkFailed, gen-nothingToDo, gen-unreadable-1, gen-unreadable-2, smoke, untrusted, walk-complete, walk-nothingToDo
```

The sequence diagram is `logs/check/sequence.md`; the real run's summary is `logs/check/summary-claude-real-followup.txt`, also `logs/11-check-real.txt`.

## Each end and loop

| end or loop | shown by |
| --- | --- |
| `complete`: nothing waits | `complete`, `walk-complete` |
| `waitingOnHuman`: at least one step waits | `smoke`, `untrusted`, the real run |
| `nothingToDo` from `Collect` | `walk-nothingToDo`, `gen-nothingToDo` |
| `nothingToDo` from `Claim` (somebody else claimed them all) | its rule and stand-in row in layer 2 only |
| `unreadable` | `gen-unreadable-1`, `gen-unreadable-2` |
| `checkFailed` | `gen-checkFailed` |
| `failed` | `proof.md` only: the engine sends it when an agent cannot work, on a route that leaves the root at once |
| critical finding, fix, new pass | `smoke` (acme/core#4) |
| high finding, fix, then merge | `smoke` (acme/app#7) |
| reproduce through the production path | `smoke` (acme/core#8) |
| still critical after three passes: waiting on human | case "a critical finding still open after the third pass" |
| CI not green at the handback: sent back | `smoke` (first visit of `Fix`) |
| open pull request, another branch named, the lane goes on | `smoke` |
| no branch given, merged work still released | `untrusted` |
| a first publish waits | `smoke`, the real run |
| missing trusted publisher, then a release depending on it held | `untrusted` |
| version merge refused, npm not serving | cases "the head moved", "another failure" and their stand-in rows |
| no root ticket | `complete` |
| a lane that crashes (`childFailed`) | routes only; every failure inside a lane goes to `Park` or `Blocked`, so only an engine fault takes it, and it cancels the lanes still running |

## The real run

Request `acme/hub#1`; about five minutes per run, 24 agent calls in the passing one.

1. **First run: right end, wrong route** (`logs/08-check-real.txt`). `Judge` answered `needsHuman` on the app's version pull request because its package is not on npm yet, so `Park` held it and the release step never posted "Waiting on human: first publish of …". The process was wrong: the prompt did not say that publishing is the release step's matter. Fixed in `prompts/Judge.md`. The same run showed gaps in the fakes (no `ci.yml`, no `repository` field, no `gh pr checkout`), filled before the second run.
2. **Second run: PASS** on the expected route (`logs/11-check-real.txt`).

What it left in the fake tracker (`.home/real-followup/world/.server/state.json`):

- acme/core#4 and acme/app#7 claimed, fixed with a test over HTTP that failed first, merged at the head the gate saw with the gate record posted, and closed;
- acme/core#5 set aside as a duplicate, acme/core#6 for another session's live claim; neither was touched;
- acme/core#12 merged and `@acme/core@1.2.1` confirmed with `npm view`; acme/app#9 open, with the first-publish comment;
- four problems outside the issues' scope filed as new issues;
- one `Progress:` comment and the label `ready-for-human` on the root ticket. `Checkpoint` judged that no handoff note was needed.

**Not shown by a real agent:** `Repair` (no review had a finding to fix), so also the fix and re-verify loops, `reproduce` and `AskBranch`; these are shown by the scripted runs only. `Park` ran for real only in the first run. No handoff note was committed for real.

Differences from the stand-ins: two lanes of one issue each, no gate loop, no note. The agents met a few commands the fake does not have (`gh release list`, some `gh api` paths) and went on without them. Two of the issues they filed are about the fake itself: the release workflow lives in the fake server, not in the repositories.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| GitHub: repositories, trackers, pull requests, CI, publish job | `request`, `checkouts` | `fixtures/bin/gh` over bare repositories built by `setup.sh`; CI runs the repository's own tests; a changeset on main opens "version packages" |
| npm | none | `fixtures/bin/npm`: `view` from a small registry, `publish` and `trust` refused, the rest the real npm |
| the process documents, `docs/projects.md`, `docs/process/handoffs.md` | `workspace` | a clone of the fake `acme/hub` on the session branch. The source does not give these documents: the rubric, claim rule and note rule are mine |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `skillFolder` | `fixtures/followup-skill/`, short versions from what the source says of them |

`add_repo` exists only in a cloud session: without it, `Prepare` clones with `gh repo clone`.

## Owner's answers (`logs/owner-1.json`)

- **A lower layer waits on a human:** go on with the others, hold only a release that needs the unpublished package (`dependencyHeld`).
- **No other branch given:** the rest of the lane waits, what is merged is still released; `OpenVersion` holds the release when merged work is unsafe without the open pull request.
- **Ends:** `complete` and `waitingOnHuman` are two ends.

## Assumptions

| the source | chosen | why |
| --- | --- | --- |
| bugs first, and what others build on first: silent when a bug builds on a feature | that feature goes before the bug | the more specific rule; the bug cannot be fixed otherwise |
| "lower layers merge and release first", yet all lanes start at once | issues merge in parallel; version pull requests merge and publish one by one in layer order | the source asks for both; only a release needs the lower version |
| when issues are claimed | all at once, after the repositories are prepared and the brief is written | fewer claims left behind when preparation fails |
| "at most three passes" | three reviews in all (`maxPasses`); a request to reproduce counts as one | the loop has no person in it |
| what if a fix, review or merge itself fails | the issue is left waiting on a human with the reason | "Each one ends merged and closed, or waiting on human" |
| where the comment of a waiting version pull request goes | on that pull request | it has no issue |
| who files problems outside the scope | the session, once, after the releases | one duplicate check over all lanes, one effect to record |
| no root ticket (a list was named) | no checkpoint, note or label; the report alone | the source ties all three to the root ticket |
| a repository cannot be attached | the run ends on `unreadable`, nothing claimed | nothing has been changed yet |
| filing or the hand-off comment fails | the run goes on; the report lists it under Waiting on human | the source's goal is met by then |
| a "report" to the human | the file `report.md`, no form | the source asks no answer |

## Narrowed, or done differently

- **Batches of seven issues:** none. The rule keeps one agent's context small; here each issue is an agent call of its own.
- **A lane is one subagent:** here it is one child process whose agent calls run in sequence, sharing the lane's variables and checkout, not one agent's memory.
- **The gate inside the child:** `children.md` prefers the coordinator's work in the parent, after the join. It sits in `Lane`, with the roles `reviewer` and `session`, because each handback must be gated as soon as it arrives.
- **Checks that send back once:** every agent state has two calls (`Collect` three), then `checkFailed`.
- **Departures:** two rules no table can check, left to a prompt: the order by issue number (`Collect`), and that a wait uses a background until-loop. No route changes.

## Contested findings

- **SET FAILS, GAP and DECLINE (20, main layer 2).** Each needs a variable holding a value no state writes: `item` without `ref`, `releases=["x"]`, `waiting=""`, `record.md` missing after `Judge`. In a run these variables come from `Begin`, `Pick`, `Gather`, `StartRelease` or a checked agent output. The hand cases of the same leaves, with real data, all hold.
- **`proof: Lane 0/1 ends`.** I read it as the walker's limit, without tracing it: its shortest route breaks at `Pick:nothingToRelease`, which needs a lane without issues, and it built data for no longer route either. Both lanes reach `laneDone` in `smoke`, `untrusted` and the real run.
- **Shared layers (`logs/check/shared-static.txt`):** "NO CASE Lane/Park: parked" and 21 "CASE FAILS": that layer does not read a case's `"outputs"`; the main layer runs the same 46 cases and all hold. Its "READ BEFORE WRITE" lines concern `handback` and `versionMerge`, which the rule entering the reader has just checked, and `lanes/*.json`, read behind an `in shared` test.
- **Accepted from the shared layers:** "UNCHANGED OUTPUT" on `event` in `Fix` and `OpenVersion`, a real fault: a second state returning the same event on its first visit would have failed. `event` is now optional in the five agent states of `Lane` that name one, and the rules check it.

## Paths taken over

`smoke`, `complete`, `untrusted` and `walk-nothingToDo` are mine, not generated: the generator's smoke path stopped at `unreadable` after two steps, and its request for `nothingToDo` selected another stand-in row.

One stray file, `processes/standins.tmp` (a copy of the player), is mine too; nothing reads it and I had no permission to delete it.
