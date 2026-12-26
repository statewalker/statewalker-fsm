# Evaluation: s7-followup-skill, alternative C, iteration C1

Evaluator: fresh context. Everything below was rerun on copies (`…/scratchpad/eval/C1/s7-followup-skill/{a,b,c}`), with a frozen copy of the skill's scripts and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Summary |
| --- | --- | --- |
| C1 | 3 | validate and build are clean |
| C2 | 0 | 2 of the 9 expected ends, loops and tests run and pass. The `waitingOnHuman` path FAILs its own route check. Five required tests have no path. `static.txt` lists no routes. |
| C3 | 3 | MAPPING.md covers every sentence of the source. Every addition traces to an owner answer. |
| C4 | 2 | The primitives are right and the tiers fit. The hierarchy is flat (no phase composites), and child results reach the parent through shared files, not declared outputs. |
| C5 | 3 | Descriptions are imperatives, outcomes are checkable, and the Goals section ties each composite's outcome to its children |
| C6 | 2 | Tables only, no code. Two polling waits have no bound. The skill's case layer reports 17 `SET FAILS`/`GAP` rule findings, so plain `check.sh` stops with `LAYERS FAILED`. |
| C7 | 3 | Two fresh runs end the same, with the same children and identical data files |
| C8 | 2 | 5 `check-c.sh` runs, 1 Review→Design send-back (3 rework calls), 1615 s of machine time |
| C9 | fail | NOT ENDED: the check stopped the run while the reviewer agent was still working. This is a check-script bug, not the library's fault. |

Total: 18 / 24.

## C1: valid and built (3)

- `a/logs/check/validate.txt`: `valid: Followup, PullRequest, Repository`, with no `error` or `warning` lines.
- `cli validate processes --strict` also prints `valid: Followup, PullRequest, Repository`.
- `build.txt` prints three hashes. The rerun printed `validate: ok; build: ok`.

## C2: every path runs (0)

**Plain `check.sh a` runs no path.** It stops before the paths:

```
cases: 17 finding(s) (51 table leaves, 36445 cases, 124 from cases.json; 6388 ms)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
```

**With `CHECK_LAYERS=0` (as `check-c.sh` runs them), on copies a and b:**

```
PASS       smoke-Followup-checkFailed (checkFailed)
PASS       smoke-Followup-resolved (resolved)
FAIL       smoke-Followup-waitingOnHuman (route CollectIssues:nothingToDo: not found;route GatherResults:gathered: not found;route CheckpointRoot:revise: not found)
```

**The `waitingOnHuman` path is infeasible.** The run does end `waitingOnHuman`. The generated route, however, sets every issue aside (`CollectIssues:nothingToDo`) and then expects `GatherResults:gathered`, which needs a root ticket while `params.rootTicket` is `""`. The stand-ins take a different, real route instead (`logs/check/smoke-Followup-waitingOnHuman.txt`):

- one `Repository` child;
- `acme/core#12` merged after `mergeAfterFix`;
- `acme/core#14` sent to `JudgeFindings -waitingOnHuman->` on pass 1;
- the version gate `passed`, then `released`.

RESULT.md states this failure itself.

**What `expectations.md` asks for, and what covers it:**

| expected | path | result |
| --- | --- | --- |
| end: all merged and released | none. `resolved` is only run through `nothingToDo` | not covered |
| end: some waiting on human | smoke-Followup-waitingOnHuman | end reached, path FAILs its checks |
| end: nothing to do | smoke-Followup-resolved | PASS |
| failures routed | smoke-Followup-checkFailed (CollectIssues revise ×2 → checkFailed) | PASS |
| two lanes at once | none; the fixture has one repository (`lanes` holds only `acme-core`) | not covered |
| a lane with ≥2 issues in sequence | taken inside the failing path (`PickNextIssue` ×3) | pinned by no check |
| critical finding fixed and re-verified | none. `reverify` is in no run | not covered |
| three-pass limit → Waiting on human | none. The stand-in goes waiting on pass 1 | not covered |
| release with a brand-new package | none. `AskFirstPublish` is in no run | not covered |

**The layers cannot fill the gaps.** `logs/check/static.txt` gives only counts (`PullRequest 58 pairs, 26 covering routes`). It lists no covering route and no rule case, so by the rule in the evaluation prompt the layers cover none of these.

**The three path files pin almost nothing:**

- They are identical except for `expect` and `route`: same `params`, `answers: []`.
- The stand-ins never match on `path`, so all three run the same stand-in rows. The routes differ only through the rows' retry/`attempt` logic.
- No AMBIGUOUS line was printed, because not every path passed.

**The process that holds the loops gets no path.** Smoke paths come only from the top process (`static.mjs`: `for (const pname of tops)`). Every required loop (re-verify, three passes, brand-new package) lives in the child processes `PullRequest` and `Repository`, so none of them can get a smoke path.

**Score.** 2 of 9 covered and passing, below ½: 0.

## C3: fidelity (3)

- **MAPPING.md maps every step:** lines 9–52 cover steps 1–6 and "Along the way". "Left out", lines 117–125, marks the runtime-only sentences with a reason (front matter; "lanes have no Agent tool"; background pollers; context window).
- **The gate's placement is reasoned.** It sits in the `Repository` child (`RunIssueGate`), with the gate states cast as `session` (line 149). The reason is given at line 122 ("a reason of the source's runtime; the session runs the gate"), which `expectations.md` accepts.
- **Each addition comes from an owner answer:**
  - `WaitForLowerRelease` and `WaitForReleaseTurn` (q1);
  - `HoldRelease` (q2);
  - `RepairCi` and the attempt bound (q6);
  - `RerunPublishJob` and the five npm checks (q7);
  - `noRootTicket` (q8).

  The guesses beyond the answers are marked "(assumed)": the moved version head (line 94) and CI red after `mergeAfterFix` (line 92).
- **The specific source points are present:**
  - set aside with a reason (`setAside`, `ClaimIssue alreadyClaimed`);
  - batches (`batch`, `batchSize`);
  - the three ends;
  - the Wayfinder rule (`CheckWaiting`/`MarkRootTicket`, `rootTicketKind`);
  - handoff-note-only-when-needed (`DecideNote`).

  Nothing is invented without a source line or answer.

## C4: right primitives (2)

**Right:**

- The person's steps are an `asks` (`Repository/AskBranchName.asks.branch`, addressee `person`).
- Data decisions are tables: `PickNextIssue`, `CheckRelease`, `CheckReleaseHolds`, `RouteByKind`, `CheckWaiting`.
- Lanes are spawned children: `RunRepositories` spawns one `Repository` per item of `vars.lanes`.
- Each gate is a child: `RunIssueGate`'s `spawn.forEach "[vars.issue]"`, key `"gate-" + slug(item.ref)`.
- Agent work is prompts with stand-ins and tools; `Write` is given where files are written (`StartLanes`, `WriteNote`, `FixIssue`, `RepairCi`, `FixFindings`).
- Polling waits are timers (`after: {"1m": "recheck"}`).

**Faults:**

- **The hierarchy is flat.**
  - Each process is one composite (its root) over flat leaves. `Repository` has 26 leaves, mixing two clear phases with no composite: the lane (OpenLane…MarkRestWaiting) and the release (CheckRelease…CloseRepository). `PullRequest` has 13.
  - No phase gets its own description, outcome or `outputs`.
  - The `Repository` and `PullRequest` roots declare no `outputs`. Only `Followup` declares one (`report.md`).
  - **Child results do not flow up as outputs.** They travel through shared files (`repositories/<id>.json`, `gates/<id>.json`). `RecordIssueGate`, `RecordVersionGate`, `GatherResults` and `WaitForReleaseTurn` read them back with `parse(shared[...])` tables. These are exactly the tables the case layer flags `SET FAILS`/`GAP`.
- **The CI and publish waits are agent until-loops** (`WaitForCi`, `WaitForPublish`), not timers. The owner's 60-minute limit is enforced only inside the prompt (`expired` is an agent-claimed event).

**Context reaches the agents from ancestors.** "Where this state sits", from `c/.home/smoke-Followup-waitingOnHuman/runs/*/instances/root.1.2/jobs/agent.JudgeFindings.1.json` (scripted run, copy a):

> Where this state sits
> - Part of the process Repository — One repository's part of the follow-up: its lane works the issues strictly in sequence, each through the gate, then the session releases what merged, in its turn. Expected outcome: Each issue of the repository is merged and closed, set aside or waiting on human, …
> - Started by its state Repository › RunIssueGate — Run the gate on the issue's pull request. Expected outcome: The gate merged the pull request, or left it open waiting on a human; gates/<id>.json says which.
> - Process PullRequest — The merge gate for one pull request, … Expected outcome: The pull request passed the gate …

Its Inputs block then lists `repository`, `pullRequest`, `kind`, `issue`, `head`, `pass`, `findings`, `triedToBreak`, `reproduction`, `risk`, all with values. That is context from the ancestors' descriptions and inputs, not hand-written text.

**Tiers and effort.** The roots default to `small/low`. Every agent state sets its own tier and effort, and none uses a vendor `agent.model`.

| state | tier / effort | fit |
| --- | --- | --- |
| Followup/CollectIssues | normal / medium | ok: checking and ordering against rules |
| Followup/PrepareRepositories | normal / low | ok |
| Followup/StartLanes | normal / medium | ok: writing a brief |
| Followup/CheckpointRoot | small / low | ok: comment from a table |
| Followup/DecideNote | normal / medium | ok: a judgment |
| Followup/WriteNote | normal / medium | ok: writing |
| Followup/PublishNote | small / low | ok |
| Followup/MarkRootTicket | small / low | ok |
| Repository/ClaimIssue | small / low | ok |
| Repository/FixIssue | big / high | ok: code across files |
| Repository/MarkIssueWaiting, AskFirstPublish, AskTrustedPublisher, MarkReleaseWaiting | small / medium | ok: write exact steps |
| Repository/MarkRestWaiting, HoldRelease, MergeVersion, WaitForPublish, RerunPublishJob, ConfirmVersions | small / low | ok: mechanical |
| Repository/PrepareVersion | normal / medium | ok |
| PullRequest/WaitForCi, RerunFailedJobs, PostRecord, MergePullRequest | small / low | ok |
| PullRequest/RepairCi, FixFindings | big / high | ok: code |
| PullRequest/NameRisk | normal / medium | ok |
| PullRequest/ReviewPullRequest | big / high | ok: adversarial review |
| PullRequest/JudgeFindings | normal / high | ok: judging against a rubric |
| PullRequest/MarkWaiting | small / medium | ok |

No tier fault.

## C5: goals and events (3)

- Descriptions are imperatives: "Run the gate on the issue's pull request.", "Ask the human for another branch name …".
- Outcomes are checkable facts, often naming the file that proves them: "gates/<id>.json says which"; "turn.json says yes: …".
- Event descriptions name one fact: `gated` "The gate ended for the issue's pull request."; `reproduce` "The session found that the evidence for the fix bypasses the production path."
- MAPPING.md "Goals" (lines 158–163) names, for each process outcome, the children that produce it.

**Expert answers (all honoured):**

| answer | where it is honoured |
| --- | --- |
| q1: parallel lanes, releases ordered, a dependency waits | `WaitForLowerRelease`, `WaitForReleaseTurn` |
| q2: only dependents of a blocked release wait | `CheckReleaseHolds dependsOnBlocked` → `HoldRelease` |
| q3: three passes, the first included | `reverify` guard `int(vars.pass) < int(constants.passes)` |
| q4: no deadline; decline → rest waiting, naming the blocker | `AskBranchName declined` → `MarkRestWaiting` |
| q5: what merged is released | `CheckRelease`, `PrepareVersion nothingReleasable` |
| q6: 60 min, three attempts, flake re-run and filed | `WaitForCi expired`/`attemptsSpent`, `RerunFailedJobs` |
| q7: 60 min, one re-run, five npm checks, never reported as released | `WaitForPublish`, `RerunPublishJob`, `ConfirmVersions`, `MarkReleaseWaiting` |
| q8: no root ticket → skip, create none | `GatherResults noRootTicket` |

None is overridden.

## C6: code (2)

**Clean:**

- No trigger or handler code. The only TypeScript is the fixed stand-in player (`*/lib/standins.ts`, `*/scripted/index.ts`), and its imports are only `../scripted/standins.json` and `../lib/standins.ts`.
- Spawn keys are fixed (`"gate-" + slug(item.ref)`, `params.id`).
- The bounded loops are bounded:
  - `pass` < `constants.passes`;
  - `attempts` (three);
  - `headMoves` (three);
  - `publishReruns` (one);
  - the issue loop, by `position`;
  - `reproduce`, once per pass.

**Faults:**

- **Two waits poll forever.** `WaitForLowerRelease` and `WaitForReleaseTurn` re-check every minute with no limit (RESULT.md "Departures"; layer note `RULE NO CASE … recheck`). They are a loop with no person and no bound. The only escape is a sibling's `childFailed`.
- **The rule tables are fragile:**

  ```
  RULE  SET FAILS   Repository/RecordIssueGate: merged: … in 126 cases … gate.json: No such key: ref
  RULE  SET FAILS   Repository/RecordVersionGate: passed: … version-gate.json: No such key: headSha
  RULE  SET FAILS   Repository/FixIssue: pullRequestReady: … No such key: filed
  ```

  These `set`/`reason` expressions dereference file fields and variables without `has()` guards, and `GAP`s leave cases with no rule. The skill's `check.sh` treats them as findings that stop the paths (`LAYERS FAILED`). Alternative C downgraded them to advisory.

## C7: reproducible (3)

- Copies a and b give the same three lines (PASS, PASS, FAIL with the same mismatches).
- The `waitingOnHuman` run gives `children: {"Repository":1,"PullRequest":3}` both times, and the same route for `root.1`, `root.1.1`, `root.1.2` and `root.1.3`.
- `diff -rq -x log -x jobs` over the two runs' `instances/` differs only in `snapshot.json` (timestamps). Every data file, including `report.md`, is identical.

## C8: effort (2)

From `logs/metrics.json` and `logs/calls.jsonl`:

| measure | value |
| --- | --- |
| wall time | 1652 s |
| expert's wait | 37 s |
| machine time | 1615 s (≈27 min) |
| agent calls | 10 |
| rework calls | 3 |
| cost | $7.28 |

- **Validate attempts: 5.** The Designer ran `check-c.sh` five times, each with validate (RESULT.md: "four while building, one after the send-back").
- **Reworks: 1.** One Review→Design send-back: the first review verdict was `toDesign` (engine-history), then `accepted`.
- **Dead ends: none.** There was no Check→Design.

5 attempts is ≤ 6, so the score is 2.

## C9: real agent (fail)

**Command:** `CHECK_LIMIT=900 CHECK_LAYERS=0 check.sh c claude smoke-Followup-waitingOnHuman`. This is the only path through the agent states; there is no `paths/real-*.json`.

**Output:**

```
NOT ENDED  smoke-Followup-waitingOnHuman (expected waitingOnHuman; waits on nothing: root.1.1 PullRequest/ReviewPullRequest;root.1 Repository/RunIssueGate;Followup/RunRepositories)
```

**What the agents did before the stop** (history):

| state | model | result |
| --- | --- | --- |
| CollectIssues | sonnet | Correct lanes: `acme/core#12` bug first, with a risk note naming the dependent `acme/server`. `#9` set aside as closed. |
| PrepareRepositories | — | Ran twice (one send-back by its check), then gave release mechanics read from PUBLISHING.md |
| StartLanes | — | ran |
| ClaimIssue | haiku | ran |
| FixIssue | opus/high | Wrote a failing test first and pushed `acme/core#15`, head `7c5f479…`. `failingTestFirst` quotes the assertion. |
| WaitForCi | — | ran |
| NameRisk | — | ran |
| ReviewPullRequest | opus | Was cloning into its own scratch folder ("The `gh` clone isn't supported here, so I'll clone from the git origin into my own scratch folder.") when the check quit, about 20 s after it started |

**Why it stopped: a check-script bug.** The job file `root.1.1/jobs/agent.ReviewPullRequest.1.json` has `"status": "started"`. `scripts/trace.mjs` `waits()` counts only `["pending", "blocked", "running"]` as live (around line 280). So a working agent quiet for 6 s (a long Bash) reads as "waits on nothing", and the run is killed.

**The library did not fail.** The check did. The run was not repeated (one run allowed).

## Path checks themselves

- The three paths share `params` and `answers: []`. Only `expect` and `route` differ.
- The `waitingOnHuman` route is infeasible: `nothingToDo` leaves nothing to wait on, and `gathered` needs a root ticket the params leave empty. Its checks can never pass.
- The `resolved` and `checkFailed` routes pin real but trivial routes: no lane, no child.
- No check pins `children`, `files` or `vars`.
- `paths-needed` reports `82 crossings, 0 covered`.

## Findings

1. **skill, high.** `scripts/trace.mjs` `waits()` ignores agent jobs whose status is `"started"`. With a real agent, `check.sh` kills a run whose agent is working but quiet for 6 s (here the reviewer, mid-clone) and reports `NOT ENDED … waits on nothing`. Fix: in `.claude/skills/fsm-process-from-description/scripts/trace.mjs` `waits()`, treat `started` like `running`, or better, any job whose last attempt has no `endedAt`. Also add a test in `scripts/test/` with a started agent job.
2. **skill, medium.** `check.sh` stops at `LAYERS FAILED` on `RULE SET FAILS`/`GAP` findings caused by generated cases with missing fields that the writer always provides (RESULT.md "Findings left"). The library must then add `has()` guards or hand cases; otherwise no path runs. Fix: in `scripts/cases.mjs`, build file and variable cases from the writer's declared output shape (the writer's `write.content`, or the schema), or the message should say so. Also state in SKILL.md's check step that `SET FAILS` on a field read from a shared file means "guard it with `has()` or add a hand case in `processes/cases.json`".
3. **scenario/eval, low.** The prompt says C1 alternative-C paths list routes "in `logs/check/static.txt`", but this C1 export's `static.txt` has only counts. The C1 `static.mjs` did not print covering routes. Fix: re-export the C1 runs with the current `static.mjs`, or say in `alternatives/C-roles/tools/eval-prompt-c.sh` that C1 has no route listing.

## Top three changes to alternative C

1. **Generate smoke paths for spawned processes and pin the children** (`alternatives/C-roles/tools/static.mjs`).
   - Today: `for (const pname of tops)` makes paths only for `Followup`. Every loop `expectations.md` asks for (re-verify, three passes, brand-new package, two lanes) lives in `PullRequest`/`Repository` and is never run.
   - Change: generate one path per covering route of each spawned process, run on its own with `params` from `processes/cases.json._params`. Give top-level paths `children`/`instances` route checks, so that `root.1.*` routes are pinned too.
2. **Make generated routes feasible and drive the stand-ins from them** (`static.mjs`; the Designer prompt in `processes/Roles/prompts/Design.md`).
   - Today: the walker picked `CollectIssues:nothingToDo → GatherResults:gathered`, which the data forbids, while the stand-ins ignore the path and take one fixed route.
   - Change: either drop a route whose consecutive rule cases contradict each other (replay the route's cases through the data-flow layer), or have the Designer write `when: {"path": …}` stand-in rows per generated path.
   - Also make a smoke FAIL a hard finding in `tools/check-c.sh`, not advisory. Here a failing path went to the Reviewer, who accepted it.
3. **Have the Reviewer check `expectations`-style coverage and the hierarchy** (Reviewer prompt in `processes/Roles/prompts/Review.md`).
   - The Reviewer accepted a library with these gaps:
     - one repository in the fixture (no parallel lanes possible);
     - 26 flat leaves in `Repository`;
     - child results passed through shared files instead of declared `outputs`;
     - two unbounded polls.
   - Change: add explicit review questions:
     - does each parallel group, loop and bound named by the source appear in some smoke path?
     - are phases composites with outcomes and outputs?
     - does every loop without a person have a bound?
   - Count a "no" as `toDesign`. Then the 17 `SET FAILS`/`GAP` advisories would also have been fixed rather than explained away.
