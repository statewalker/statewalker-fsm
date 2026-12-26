# Evaluation: F2i2 / s7-followup-skill

Fresh evaluator. Everything below was rerun on copies in `/tmp/claude-0/s/243640987280/scratchpad/eval/F2i2/eval/s7-followup-skill/` (copies `a`, `b` for `check.sh`, `c` for `--static --paths` and the code checks), with a frozen copy of the skill's scripts (`scripts/`, identical to `.claude/skills/fsm-process-from-description/scripts` at copy time), `FSM_CLI=packages/fsm.process/scripts/cli.mjs`, `CHECK_JOBS=1`.

Scores: C1 3, C2 3, C3 2, C4 3, C5 3, C6 3, C7 3, C8 2. **Total 22 / 24. C9: pass.**

## Reruns

| command | result |
| --- | --- |
| `node F2-fractal-skill/scripts/contract.mjs diff c` | `STUBS   none` / `contracts: unchanged` |
| `cli validate c/processes` and `--strict` | `valid: FollowUp, Gate, Lane`, no warnings |
| `cli build c/processes --home …/bh` | three digests, no error |
| `check.sh a` (default, layers on) | `validate: ok; build: ok`, `routes: ok`, `cases: ok (36 table leaves, 17292 cases…)`, **11/11 PASS**, no `AMBIGUOUS`, no LAYERS FAILED; 27 s |
| `check.sh b` | identical output to `a` (diff ignoring timings: same) |
| `check.sh a` a second time | same 11 PASS; now `branches: 21 decision branches, 21 taken by a path` (first run on a fresh copy: `6 taken`, 15 `BRANCH … no path takes this decision branch` lines; see finding 1) |
| `check.sh --static --paths c` | `static: ok, 1 warning(s) (3 processes, 41/41 states reached, 10 ends witnessed…)`; `paths: 2 generated for FollowUp (0 pass, 2 fail), 19 not generated; ends 1/3, decision branches 2/19`; both fail with `error P3 FollowUp FollowUp/scripted/index.ts: exports "_system", which names no state`; 19 `not generated … (FollowUp/Lanes: no child end makes its join take handedBack)`; paths layer 225 s |
| `sleep 3000 \| check.sh a claude real-one-lane` | **PASS real-one-lane (resolved)**, 13 agent calls (Fix not called this time), about 12 min |

The default `check.sh` did not stop at LAYERS FAILED, so no `CHECK_LAYERS=0` run was needed.

## C1 Valid and built: 3

`valid: FollowUp, Gate, Lane` with and without `--strict`, no warnings; build clean (rerun above). The one static warning (`READ BEFORE WRITE FollowUp/Lanes lane-brief.md`) is from the static layer, not `validate`, and is explained in RESULT.md (the `briefed` rule tests the file).

## C2 Every path runs: 3

Every expected end and test is run by a passing path (traces in `a/logs/check/*.trace.json`):

| expectation | path, evidence |
| --- | --- |
| end: all merged and released | `two-lanes` → `resolved`; `issue-left-out` → `resolved` |
| end: some waiting on human | `critical-held`, `branch-declined`, `blocked-then-held`, `releases-held`, `failures-listed` → `waitingOnHuman` |
| end: nothing to do | `nothing-to-do`, `gen-nothingToDo` → `nothingToDo` |
| failures routed | `failures-listed`: `root.1 Resolve:failed Stopped:stopped …`, `root.2.1 Review:failed` → lane `GateIssue:childFailed HoldIssue:issueHeld`; run ends `waitingOnHuman`, not failed |
| two lanes at once | `two-lanes` `children {"Lane": 2, "Gate": 5}` |
| a lane with ≥ 2 issues in sequence | `two-lanes` root.1: `PickIssue:next … Merge:merged PickIssue:next … Merge:merged PickIssue:done` |
| critical finding fixed and re-verified | `critical-held` root.1.2: `Judge:reverify Fix:fixed AfterFix:toReverify Review:reviewed Judge:merge Record:passed` |
| three-pass limit → Waiting on human | `critical-held` and `branch-declined` root.1.1: three `Review:reviewed`, then `Judge:toHuman Record:held` |
| brand-new package release | `releases-held` route `ReadRelease:firstPublish`, `HoldRelease:releaseHeld`; file check `acme/tool#70: first publish of @acme/tool` |
| 404 for an existing package | `releases-held` `ConfirmPublish:notTrusted`, dependents held (`PickRelease:heldBack`) |

Only proved by the static layers (routes/cases, never run by a path): the ends `failed`, `childFailed`, the `checkFailed` of agents other than `Collect` (layer 1 prints `unproved FollowUp: 27 of 57 pair(s)…`, `Gate: 9 of 21`, `Lane: 12 of 33`, all `revise`/`failed`/`checkFailed` pairs), `AskBranch` expiry, `Unversioned:noted`, `NoteRelease`, `ConfirmPublish:unconfirmed`. The generated paths (`--paths`) cover only `nothingToDo` and `checkFailed`; the two other ends and every branch after `Lanes` are covered by hand paths only.

Path checks: each hand path pins what makes it distinct (`critical-held` the `AskBranch` visits and forms, `releases-held` the route through `notTrusted`/`firstPublish` and `vars.mark = "comment"` for the Wayfinder ticket, `blocked-then-held` route `Remaining:branchFree` …). No `AMBIGUOUS` line. Redundant, not vacuous: `gen-nothingToDo` duplicates `nothing-to-do` and `gen-checkFailed` duplicates `lanes-unusable` (the layer itself says "keep 5 of 12 paths"). 32 `NEEDED` crossings (variables passed to agents, e.g. `Gate: var findings (Review → Judge, Fix)`) are checked by no path.

## C3 Fidelity: 2

MAPPING.md covers every step and the "Along the way" bullets, sentence by sentence; the chart matches it. The gate's placement under the lane (the source puts it in the parent) is reasoned in MAPPING.md ("It hangs under the lane so that a handback is gated at once … its `Judge` is the coordinator's and its `Review` a fresh agent"), as the expectations ask. The seven-issue batches are marked as met by one agent call per issue, with the source's reason. "subagents return their findings as text" is out of scope with a reason. Waiting on human is per issue, stops the lane (`Remaining:branchBlocked → AskBranch`), others go on.

Minus one point, inventions not in the source and not from the owner:
- `Lane/AskBranch` `"deadline": "4h"` (`processes/Lane/process.fsm.json:370`), routed as a decline; RESULT.md lists it under "Mine".
- Releases wait until every lane has handed back; the owner's answer 1 (`questions-1.json`) asked to release a repository once its lane and lower layers are done. The departure is stated (engine limit) but it is a change of the source's order, not a decision from it.

Fixtures (`fixtures/workspace/docs/*`, `fixtures/briefs/*`) invent the content of the unseen documents, but only as fakes for the real-agent path; the process itself takes them as parameters `docs`, `briefs`, which is what the expectations ask.

## C4 Right primitives: 3

- People: one `asks` (`Lane/AskBranch`, kind questions, with a `reask` loop); everything else left to the human goes into `waiting` lines and comments by agent states, as the source does.
- Decisions on data are tables: `PickIssue`, `Remaining`, `ReadGate`, `AfterFix`, `Record`, `PickRelease`, `ReadRelease`, `ListLeft`, `Report`. The three-pass bound is a rule, not a prompt: `Gate/process.fsm.json:210` `outputs.event in ["reverify","askAgain"] && int(vars.pass) >= 3 … → toHuman`, and `reverify` needs `int(vars.pass) < 3`.
- Parallel lanes: `FollowUp/Lanes` `spawn.forEach vars.lanes`, key `"lane-" + item.id`; per PR the `Gate` child (`GateIssue`, `GateRelease`). A child's result reaches the parent through shared data (`lanes/<id>.json`, `gates/<key>.json`, read by `Gather`, `ReadGate`, `ReadRelease`), shown in `cli sequence` (`logs/29-sequence-final.txt`).
- Outside systems: agents with `Bash` (gh, npm) and `Write` where they write files (`Brief`, `Note`; `Resolve`, `Fix` with `Edit`); fakes in `fixtures/`.
- Hierarchy: `Release` and `HandOff` are real phases with a description, an outcome and declared outputs their leaves write (`Release`: `released`, `waiting`; `HandOff`: `message`). The agent prompts get their context from ancestors: the `Judge` prompt of `critical-held` (`a/.home/critical-held/runs/…/instances/root.1.1/jobs/agent.Judge.2.json`):

  > ## Where this state sits
  > - Part of the process Lane — Work one repository's issues strictly in sequence, then hand back its version pull request. Expected outcome: lanes/<id>.json in the run's shared data names each issue's pull request and state, the version pull request and what waits on the human.
  > - Started by its state Lane › GateIssue — Run the merge gate on the lane's pull request. Expected outcome: gates/<gateKey>.json in the shared data holds the gate's decision and record.
  >   - variable `issue` = "acme/core#40" — The issue. …
  > - Process Gate — Run the merge gate on one pull request. Expected outcome: gates/<key>.json in the run's shared data holds the decision …

  (It names the lane, not `FollowUp`, two levels up; enough for the gate's work.)
- Tiers and efforts (root defaults `normal`/`medium` on all three processes; no `agent.model`):

| state | tier / effort | fit |
| --- | --- | --- |
| FollowUp/Collect | normal/medium (inherited) | ok (checks and ordering by rules) |
| FollowUp/Prepare | normal/medium (inh.) | ok |
| FollowUp/Brief | normal/medium (inh.) | ok (writing) |
| FollowUp/MergeVersion | small/low | ok (mechanical) |
| FollowUp/ConfirmPublish | normal/medium (inh.) | acceptable; a check with clear rules could be small/low |
| FollowUp/HoldRelease | normal/medium (inh.) | ok |
| FollowUp/Checkpoint, Note | normal/medium (inh.) | ok |
| FollowUp/Label | small/low | ok |
| Lane/Resolve | big/high | ok (code across files) |
| Lane/Merge | small/low | ok |
| Lane/HoldIssue | normal/medium (inh.) | ok |
| Lane/Version | normal/medium (inh.) | acceptable; mostly mechanical |
| Gate/Review | big/high | ok (try to break the change) |
| Gate/Judge | big/high | a notch high: judging against the rubric's rules is normal/medium by the rubric; defensible given security classes |
| Gate/Fix | big/high | ok |

No mechanical step on `big`, no design step on `small`/`low`.

## C5 Goals and events: 3

Descriptions are imperatives ("Run the merge gate on one pull request.", "Gather what the lanes handed back, in layer order."); outcomes are checkable (`gates/<key>.json holds the decision …`). MAPPING.md "Goals" ties each composite's outcome to the children producing it (`check.sh --mapping` → `MAPPING.md: ok` in LOG.md). Event descriptions name one fact. Small blemish: `Judge` has two `toHuman` rules with different descriptions (the coordinator's choice and the pass bound), which is legitimate.

## C6 Code: 3

Tables only; the only TypeScript is `scripted/index.ts` + `lib/standins.ts` (stand-ins), importing nothing outside. Spawn keys fixed (`"lane-" + item.id`, `"gate-" + item`). Loops without a person are bounded: the gate by `pass < 3`, `PickIssue`/`PickRelease` by their lists, every agent by `rounds` (`max: 3, onExhausted: checkFailed`). `AskBranch`'s `reask` loop has a person and a 4 h deadline. Note: `Gate/Review` raises `pass` by a `set` on `reviewed` (`Gate/process.fsm.json:101`, `(has(vars.pass) ? int(vars.pass) : 0) + 1`); it is part of the transition, not a handler that can re-run, and FRICTION 12 explains why `state.visit` would be wrong (it counts send-backs). Not scored down.

## C7 Reproducible: 3

`a` and `b`: same 11 ends; per path the same `children` count, the same instance count, identical `files` in the trace (script comparing `a/logs/check/*.trace.json` with `b/…`: all `True … files equal`; e.g. `two-lanes resolved 2 children, 7 instances`, `releases-held waitingOnHuman 8 instances`).

## C8 Effort: 2

From LOG.md and `logs/metrics.json`: 2 direct `cli validate --strict` runs (`15`, `16`), 24 check runs, 7 contract diffs, 3 restarts (all `FollowUp` level 1), 35 min 25 s wall (`wallSec 2152`, about 9 min of it two real-agent runs), $31.89, 0 sub-agents (so no sub-agent rework). Dead ends: the `--paths` run (248 s, 2 of 21 generated, both failing in its copy: FRICTION 1, 2), one `check.sh` call refused by permissions (environment variable before the command, 19:37:08), and round-2/3 restarts from layer findings on stale traces (FRICTION 7). Validate count alone would give 3; the dead ends give 2.

## C9 Real agent: pass

`check.sh a claude real-one-lane` (stdin kept open by `sleep 3000 |`): `PASS real-one-lane (resolved)`; route `Collect -collected-> Prepare -prepared-> Brief -briefed-> Lanes -handedBack-> Gather … ReadRelease -passed-> MergeVersion -versionMerged-> ConfirmPublish -published-> PickRelease -allReleased-> Summary … Report -resolved->`; children `{"Lane":1,"Gate":2}`. Files the agents wrote, against the outcomes:
- the fake origin has `cc4d217 fix: refuse expired sessions (#20)` (src/session.js, test/server.test.js +36 lines, a changeset) then `2e78e43 version packages (#22)`;
- the fake gh log: `issue comment 4 … "Claim: claude/follow-up"`, `issue edit 4 --add-label claimed`, `pr merge 20 --squash --match-head-commit bf763e7…`, `pr merge 22 --squash --match-head-commit 4e2784f…`, `issue comment 14 -R acme/plan` (Progress);
- fake npm: `{"@acme/core": ["1.0.0", "1.2.0", "1.2.1"]}`; `ConfirmPublish` evidence "npm view @acme/core versions lists 1.0.0, 1.2.0 and 1.2.1";
- `message` leads with "Every issue in a lane is merged and closed; nothing is blocked on you.", with the issue → PR → release table, `acme/core#21` filed once, `acme/core#2: closed` set aside.
This run took no loop (`Judge:merge` both gates, `Fix` not called); the session's second run took `fixThenMerge`. Not run by a real agent: Fix, HoldIssue, HoldRelease, Label, Note.

## Findings

1. **skill, high**: the path-coverage layer reads the traces of the previous run. On a fresh copy, `check.sh` prints `branches: 21 decision branches, 6 taken by a path` and 15 `BRANCH … no path takes this decision branch` lines although the same run then takes all 21; a second run prints `21 taken`. FRICTION 7: "the same layer reads the traces of the last run, so a library that was `cases: ok` failed after its own paths ran, with no change to the rule." **Fix**: in `.claude/skills/fsm-process-from-description/scripts/layers.mjs` (and `paths-needed.mjs` `readPaths`, which reads `logs/check/<name>.trace.json`), compute the branch and crossing report after the paths have run in this invocation (check.sh line ~198 already runs a post-path pass), and before that print "no traces yet" instead of `BRANCH` findings; never let stale traces fail or pass a layer.
2. **skill, high**: `check.sh --static --paths` is unusable on this library. (a) `scripts/smoke.mjs:886` writes `export const ${k}` for every name in `p.prompts`, including `_system`, so every generated path fails its build with `P3 … exports "_system", which names no state` (FRICTION 1). **Fix**: filter out prompt names starting with `_` there (and at :580). (b) The witness walk throws `FollowUp/Lanes: no child end makes its join take handedBack` (`smoke.mjs:364`) for a join `children.all(c, c.end == "handedBack")` over a `forEach` of lanes, so 19 of 21 ends and branches are not generated, in 225 s, with no hint which child state or rule blocked it (FRICTION 2). **Fix**: report the child process, its deepest reached state and the rule that failed; try the child's witnessed ends (Lane's only end is `handedBack`) before giving up; and F2's SKILL.md should say that when `--paths` cannot generate a branch, hand paths are the fallback.
3. **skill, medium**: the rule layer (`cases.mjs`) and the docs push work that never matters at run time: inputs the schemas forbid, `has()` guards, an undocumented `_params` in `cases.json` and `_samples` in `standins.json`; and `CHECK_LAYERS=0` is only reachable by an environment variable that the session's permissions refused (FRICTION 6, 19:37:08 "permission denied"). Related undocumented rules the session hit: an agent's claim must be the event's name (FRICTION 4), a root output produced only at good ends must be `required: false` or an early end becomes `failed` (FRICTION 8). **Fix**: make `cases.mjs` generate only schema-valid values; document `_params`/`_samples` in `references/testing.md`; add a `--no-layers` flag to `check.sh`; add the claim = event name rule and the "required root output turns an early end into failed" rule to `references/tables.md`.

Other findings:
- **skill, low**: an agent leaf cannot be checked part by part before its prompt exists (A3, E1: 26 errors at 19:32), while F2's SKILL.md puts prompts in step 5 (FRICTION 10). Fix: in F2 SKILL.md, write each agent's prompt when it is spliced in, or have the static check accept a stub prompt.
- **skill, low**: `testing.md` does not say that a `forms` check on a child's form needs its instance (`root.1/branch#1`) (FRICTION 11). Fix: add an example.
- **skill, low**: F2's stub rule "keep the part as a composite whenever its states share a cell" cannot apply to a child process with one stub (FRICTION 9); `contract.mjs diff` reports declared-as-input parameters as `CHANGED` (FRICTION 5). Fix: exempt a child's root in F2 SKILL.md; have `contract.mjs` treat a newly declared parameter it already listed as unchanged.
- **engine, low**: the "Where this state sits" section of a grandchild's prompt names its parent process but not the root (`FollowUp`); fine here, but a gate agent never sees the session's goal.
- **scenario, low**: the expectations accept either placement of the gate and either batch model, but say nothing about the release timing (after each lane vs after all); state whether waiting for every lane is acceptable.
