# Evaluation: D1 s7-followup-skill (alternative D, the compiler)

All reruns used copies in the scratch folder, with a frozen copy of the skill's scripts and `FSM_CLI` set. `a` and `b` are the folder as delivered. `c` and `c2` are the same with one change, `"request": "acme/root#1"` added to every path's `params`; they are a diagnosis and earn no C2 score. Further copies (`dlane`, `dloop`, `dnew`, `drel`) change one stand-in row each, to reach routes no path takes.

`check.sh a` stops at the rule layer (`LAYERS FAILED`), so the paths were run with `CHECK_LAYERS=0`. On `a` and `b`, `CHECK_LIMIT` was 8 s: the CLI refuses each run at once, and check.sh then waits out the whole limit (a first run at 300 s gave the same `NOT ENDED` for its first three paths and was stopped).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: Followup, Lane, Release`, no warnings; `check.sh` → `validate: ok; build: ok`. |
| C2 | 0 | 0 of 7 paths start: every `logs/check/<path>.txt` on `a` and `b` says `error: the parameters of Followup: parameters.request is required`. The paths carry only `workspace` (`paths/resolved.json`). With `request` added (`c`), 7/7 PASS in 11 s. Even then, three expected tests have no path: a critical fix re-verified, the three-pass limit, a brand-new package. Two lanes at once and two issues in sequence do run (`children: {Lane: 2}`, `root.1` visits `Fix` twice). |
| C3 | 1 | All six stages, the four briefs, the bounded gate, the branch question, first publish, the 404 and `ready-for-human` are in the chart, and batches are a reasoned departure. −1: "the other lanes go on" is broken, since the first lane to stop cancels the rest (below). −1: the source runs the gate in the parent ("which **you** run for every pull request"); the chart runs `Review` and `Judge` inside `Lane`, and no departure or `MAPPING.md` row says why. |
| C4 | 1 | Right: one `asks` for the human, CEL decisions, a spawned lane per repository, prompts with stand-ins and tools. Wrong: a child's result does not always reach its parent (`Lanes`), and `ReleaseAll` has no rule for a failed child and hangs. There are no composites at all: `Lane` is 17 flat leaves, with the gate not a region. Prompts carry irrelevant boilerplate. Tiers mostly fit (below). |
| C5 | 2 | Imperative descriptions and mostly checkable outcomes; events name their sender. `releasesRun` "was released **or** its wait recorded" joins two facts (check.sh lint). `Lanes`' outcome "Every lane's result is in the shared data" is false on `laneStopped`. |
| C6 | 2 | No trigger code: CEL tables, ordered rules, fixed spawn keys, loops bounded (`rounds` 3, `passes` 2). `LogIssue` (Lane/process.fsm.json:1640) and `LogRelease` (Release/process.fsm.json:1221) append to the file they read, so a replayed handler adds the line twice. |
| C7 | 1 | As delivered nothing runs, so there is no end to compare; both copies fail alike. Repaired copies `c` and `c2` are identical: same normalised traces for 7 paths, same hashes for 206 files. |
| C8 | 1 | 3 `compile.ts --check` runs, 4 `check.sh` runs, 584 s machine time, $4.38. The attempts alone would earn 3, but the writer used up its four check runs and stopped with the library unverified; it says so itself. The fourth run was lost to an X1 error (shared `releases.md`). |
| C9 | fail | As delivered `real-resolved` does not start (`request` missing). With it added: `FAIL real-resolved (expected resolved, got failed)` at `Collect`. |

**Total: 11 / 24.** `RESULT.md` is honest about its state: "Unverified … 0 generated path(s) pass".

## Two faults no path shows

**A stopped lane cancels the others.** `laneStopped` is `children.exists(c, c.status == "done" && !(c.end in ["handedBack"]))` (Followup/process.fsm.json:1077), so it fires at the first lane that waits, while others still work.

- `dloop` (every finding critical): `root.1 end … "status":"cancelled"` just after `laneStopped`; `lanes.md` says "acme/base — This lane left no result". Its two issues are lost, although the path still passes as `waitingOnHuman`.
- `dlane` (the reviewer's answer always malformed): a lane ends `checkFailed`, its sibling is cancelled, and the run ends **`resolved`** with "Waiting on human: Nothing." A failed lane is reported as success. (The stand-in returned an empty `waitingList`; a real agent might note the gap, but `DraftCheckpoint`'s check accepts the empty list, since `lanes.md` holds no "Waiting on human".)
- `dfix`: the rule changed to `children.all(c, c.status == "done") && children.exists(…)` lets both lanes finish: `root.1: completed`, `root.2: completed`, path PASS.

**A failed release hangs the run.** `drel` (`MergeVersion` malformed three times): `Release` ends `checkFailed`, then `NOT ENDED resolved (… waits on nothing: Followup/ReleaseAll)`. This is the rule layer's `RULE GAP Followup/ReleaseAll: 210 of 232 cases match no rule … e.g. children done:checkFailed`: a true finding, left unfixed.

What works when reached: `dloop` shows three reviews, then `passesSpent` → `PostWaiting`; `dnew` shows a brand-new package held with its comment for both repositories.

## C9

`agent.Collect.1` (claude-sonnet-5-6) asked for `acme/root#1` and got issue #12: "Both calls asked for `acme/root#1` but returned issue #12, so I'm checking how `gh` behaves here before relying on it." The fake answers every `issue view` with the same issue, with no comments, and `gh api` with an empty success. No follow-up can be found from the root ticket. The agent submitted nothing, as its prompt says ("When it cannot be reached, write nothing and return no event"), and the run ended `failed`. It wrote no files. The other 18 agent states were not run by a real agent.

## Agent prompt: where the state sits

From that run's `agent.Collect.1.json`:

> ## Where this state sits
>
> - Process Followup — Resolve a set of follow-up issues across projects: claim, fix, gate, merge, release, hand off. Expected outcome: report.md says which issues are merged and released, and the exact steps left to the human.
>
> ## Inputs
>
> - none

With no composites, that one line is all the ancestors give. `Inputs: none` contradicts the hand-written "What to read: `request`, `workspace`". Prompts of states with an outside system also end with "The repositories, their issues, pull requests and CI. is reached with the `gh` command", and the `npm` line even where npm has no part (`Claim`, `MarkTicket`, `CommitNote`).

## Tiers and efforts

All 19 have both, and none names a vendor's model.

| States | Tier / effort | Fit |
| --- | --- | --- |
| Followup: `Collect`, `Prepare`, `Brief`, `DraftCheckpoint`, `WriteNote` | normal / medium | yes |
| Followup: `Claim`, `PostCheckpoint`, `CommitNote`, `MarkTicket` | small / low | yes |
| Lane: `Fix`, `Review`, `ApplyFix` | big / high | yes |
| Lane: `Judge` | normal / high | yes |
| Lane: `VersionPr`, `PostWaiting` | small / medium | yes |
| Lane: `Merge` | small / low | mostly; it also checks for duplicates and files issues |
| Release: `MergeVersion` | normal / medium | yes |
| Release: `DraftHold` | small / low | low: it works out which repositories depend on the unserved packages |
| Release: `PostHold` | small / low | yes |

## Path checks

- Each path pins its route, which tells it apart; no `AMBIGUOUS` line on `c`.
- The `vars` checks mostly repeat stand-in samples. `setAside` has the same value in every path that checks it.
- `waiting-on-human` goes through `lanesDone`: no lane waits. The wait comes only from the stand-in's `waitingList`, so the path does not test the source's rule.
- `write-note-note-written` checks `handoff.md`'s headings, but the stand-in also writes that file on `resolved`, whose route is `noteNotNeeded`. The headings tell nothing.
- No path pins `children`, or anything inside `Lane` or `Release`. The layer reports 44 of 52 crossings with no check.
- On `resolved`, `progress.md` holds "Waiting on human: publish @acme/new" while the run ends with nothing waiting.

## Expectations

| Expectation | Met |
| --- | --- |
| Collect: checks, set aside with reason, ordered lanes | yes |
| Parallel lanes, issues in sequence, batches | yes |
| Gate per pull request, fresh reviewer, at most three passes | yes in the chart; its place in the lane is not reasoned |
| Waiting on human stops one lane, the others go on | **no**: the others are cancelled |
| Release per repository, first publish and 404 as waits | yes; a failed release hangs |
| Hand off with table, findings, filed issues, list, `ready-for-human` | yes; `MarkTicket` also runs, to do nothing, with no root ticket |
| Outside systems as inputs or fakes | present; the `gh` fake cannot support the real path |
| Ends, with failures routed | **no**: a failed lane can end `resolved`, a failed release never ends |
| The five tests | 2 of 5 are in the paths, none runs as delivered |

## What the model could not express

Departures it records:

- a wait on an outside system (CI, the publish job) with no one to answer: left inside agent steps;
- order between parallel children: releases run after all lanes, in one child;
- an issue waiting on a lower layer's release: reported as waiting, not resumed;
- batches: kept as a number on each issue.

Not recorded, though the source asks:

- the gate run by the parent on each handback;
- "wait for every child, then route by how they ended": `spawn.join`/`missing` cannot say it, nor route a failed child apart from a stopped one.

The library also lacks any path into a child's branches.

## Top three compiler changes

1. **`alternatives/D-compiler/compiler/artifacts.ts:178`** (`generatePaths`): fill every required root parameter without a default from its `example` (else a schema sample); fail the compile when a path still lacks one. The model had `example: "acme/root#1"` all along. This turns 0/7 paths into 7/7.
2. **`alternatives/D-compiler/compiler/chart.ts:147-151`** (and `spawn` in `model.schema.json`, "spawn" in `writer/GUIDE.md`): make `missing` wait for all children, and always emit a rule for children that ended `checkFailed` or `failed`, routed to a failure end by default. This removes the cancellation, the false `resolved` and the hang.
3. **`alternatives/D-compiler/compiler/routes.ts:81-85`** (with `artifacts.ts`): generate paths that enter children (the `missing` edge, each child's loop bound, exhausted event and untaken branch), with stand-in rows per child. That covers the re-verification, the three-pass limit and the first publish.

## Findings

1. **engine, high**: generated paths omit required parameters. Fix 1 above.
2. **engine, high**: the join leaves on the first stopped child and has no rule for a failed one. Fix 2 above.
3. **engine, high**: no path enters a child's branches. Fix 3 above.
4. **engine, medium**: the fake cannot serve the real path. In `writer/GUIDE.md` "Outside systems", require responses keyed by issue number and repository, a root ticket whose comments link the follow-ups, and a non-zero exit for an unknown call.
5. **skill, medium**: `check.sh` in the skill's `scripts/` waits out `CHECK_LIMIT` when the CLI exits with `error:` before a run exists, then blames "a wrong answer, a trigger that never fires, or a slow agent". Stop when the process exits and print the error line.
6. **engine, medium**: the gate's move from the parent into the lane is unreasoned. In `writer/GUIDE.md` "departures", ask for work moved between a parent and its child.
7. **engine, low**: `artifacts.ts:39` adds every system's paragraph to every such prompt, ungrammatically. Add only the systems the step uses.
8. **engine, low**: the writer's check runs ended at four with a rule finding open. In `alternatives/D-compiler/check.sh`, run the paths even after a rule finding (`CHECK_LAYERS=0` pass), so one run shows both kinds.

There are no `FRICTION:` lines: this run has no session log. The nearest evidence is the writer's closing message in `logs/d/fix-transcript.txt`: "None of the generated paths has run in any check."
