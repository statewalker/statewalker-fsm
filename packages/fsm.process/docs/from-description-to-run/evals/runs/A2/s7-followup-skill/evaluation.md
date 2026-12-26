# Evaluation: s7-followup-skill, A2 (alternative A skill, v21)

Evaluator reruns, using the frozen scripts `/tmp/claude-0/s/950942491383/scratchpad/eval/A2/eval/s7-followup-skill/scripts` (skill-v21) with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. Copies of the work folder (each with `.home` removed, so every home started fresh):

- `…/eval/s7-followup-skill/a`: full scripted check;
- `…/eval/s7-followup-skill/b`: full scripted check, run after `a`;
- `…/eval/s7-followup-skill/c`: the real-agent path.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: Followup, Lane` (strict, no warnings). Running `cli validate` directly on `b/processes` gives the same. `cli build` exits 0 with two bundle hashes. `check.sh` printed `validate: ok; build: ok`. |
| C2 | 2 | Both copies print `PASS` for all 9 scripted paths: complete, gen-checkFailed, gen-nothingToDo, gen-unreadable-1, gen-unreadable-2, smoke, untrusted, walk-complete, walk-nothingToDo. No AMBIGUOUS, REPLAY or FAIL lines (`a-check.out`, `b-check.out`). How each expectation is covered is in the C2 detail below. |
| C3 | 3 | Every stage, check, person, wait and parallel group of the source has a row in `MAPPING.md` (Stages, Required contents, Done when). The chart matches: Collect, Prepare, Brief, Claim, Lanes→Lane, Gate (Review, Judge, Repair), Merge, Park, Blocked, AskBranch, Release (PickRelease, MergeVersion, ConfirmPublish, PostWaiting), FileProblems, Checkpoint, ComposeNote, CloseRoot, Report. The batches of seven are marked out of scope for the source's context-window reason. The gate sits in the child, and MAPPING gives the reason ("each handback is gated as soon as it arrives… a gate in the parent would wait for the join"). `dependencyHeld` comes from the owner's answer (`logs/owner-1.json`). Nothing is invented. The content of the documents the source only points to was left to fixtures, with that stated (RESULT.md, Outside resources). |
| C4 | 2 | The primitives are right; the hierarchy is flat and the tiers are mostly defaults. Details in the C4 detail below. |
| C5 | 2 | The descriptions are imperatives with checkable outcomes. The events state one fact each, for example Blocked `versionLeft`: "The kind read version: the lane has nothing after it." Composite outcomes are made by their children (MAPPING "Goals"). Minor gaps: Gate's description is a noun phrase ("The merge gate the session runs…"), not an imperative. AfterRepair's outcome "Merge when afterRepair is merge…" describes a route, not a fact. |
| C6 | 3 | There is no trigger or handler code: every leaf is a table. The only imports are the fixed stand-in player (`*/scripted/index.ts` → `../lib/standins.ts`). Loops are bounded: revise twice then `checkFailed`; `maxPasses` (3) in Gate; `Pick` and `PickRelease` advance a `position`. Spawn keys are fixed (`lane-core`, `lane-app`). One nit: a stray `processes/standins.tmp`, which nothing reads (LOG 17:11). |
| C7 | 3 | All 9 paths in `a` and `b` give the same `ended`, `route:` and `visits:` lines and the same child counts (smoke and untrusted `Lane:2`; complete and walk-complete `Lane:1`). Every instance `data/` and `jobs/` blob is identical, apart from the home path, timestamps and digests in `jobs/lane-*.json` (diffed: only `workspace`, `skillFolder`, `digest` and `startedAt` differ). |
| C8 | 3 | `LOG.md`: 2 direct validate runs (01, 02) and 10 check runs over 32 min 39 s; `logs/metrics.json` gives wallSec 1973 and $9.65. No dead end: the first real run failed on the route and led to a real fix (the Judge prompt), and the second passed. |
| C9 | pass | Details in the C9 detail below. |

**Total: 21 / 24. C9: pass.**

## C2 detail: which expectations a path runs

Run by a path:

| Expectation | Path and evidence |
| --- | --- |
| all merged and released | `complete`: publish, then served, then `allReleased`, `Report:complete`. |
| some waiting on human | `smoke` and `untrusted`: `waitingOnHuman`. |
| nothing to do | `walk-nothingToDo` and `gen-nothingToDo`. |
| failures routed | `gen-checkFailed` and the `gen-unreadable-*` paths. |
| two lanes at once | `smoke`, `children: {"Lane":2}`. The history shows root.1 and root.2 starting 1 ms apart, with their steps interleaved (`inspect --history`). |
| a lane with two or more issues in sequence | `smoke`: acme/core#4, then #6, then #8; `Fix` visits 1 to 4 in root.1. |
| a critical finding fixed and re-verified | `smoke` root.1: Judge `reverify`, Repair `repaired`, AfterRepair `reverify`, Review visit 2, Judge `passed`. |
| a release with a brand-new package | `smoke`: `PickRelease:firstPublish`, then `PostWaiting:posted`. |
| a 404 from an existing package (extra) | `untrusted`: `ConfirmPublish:trustMissing`, then `dependencyHeld`. |

Proved by the layers only:

- the three-pass limit reached: only the case "a critical finding still open after the third pass" in `processes/cases.json`; no path runs it;
- `Claim:nothingToDo`, `Lanes:childFailed` and `failed` (`logs/check/proof.md`, routes).

8 of 9 required items run, which is at least ¾. On top of that, the path checks pin only the root route and the files: no path has a `children` or child `visits` check, so the Lane:2 count and the re-verify loop are not checked by `smoke` itself. They are observable only through `inspect`.

## C4 detail: primitives, hierarchy and tiers

The primitives are right:

- the person's choice is a form (`AskBranch`);
- decisions are tables (`Pick`, `Blocked`, `PickRelease`, `Passed`, `AfterRepair`);
- the lanes are spawned children, all at once;
- each agent state has a prompt, a stand-in and tools, with `Write` where it writes files (Collect, Brief, Judge);
- a child's result reaches the parent through `lanes/<id>.json`, read by `Gather`;
- the publish wait sits inside `ConfirmPublish`, which is reasoned: the job is visible only to its tools.

Gaps in the hierarchy:

- The Followup root has 13 direct children and Lane has 11; the only composites are `Release` and `Gate`.
- There is no Collect/Prepare phase and no Hand-off phase. The session ungrouped Hand-off because of D5 (LOG FRICTION, line 11).
- `Release` and `Gate` do have one purpose each, with a description, an outcome and declared `outputs` (Release: `released`, `waiting`, `problems`; Gate: `record.md`, `problems`, `handback`, `fixed`).

Agent prompts get their context from the ancestors. Quoted from `jobs/agent.Review.2.json` (smoke, root.1):

> ## Where this state sits
> - Part of the process Followup — Drive a set of follow-up issues, … Expected outcome: Every collected issue is merged and closed, or waiting on a human …
> - Started by its state Followup › Lanes — Run one lane per repository, all at once … variable `lanes` = [{"id":"core",…}] … `lane-brief.md` (the parent's file, not in your folder)
> - Process Lane — Work one repository's issues strictly in sequence … variable `maxPasses` = 3
> - Inside Lane › Gate — The merge gate the session runs on every pull request handed back …

The prompts are short (5 to 27 lines) and do not repeat that context.

Tiers (the root default is normal/medium):

| State | Tier, effort | Judgement |
| --- | --- | --- |
| Collect | normal/medium | fits |
| Prepare | normal/medium | could be small/low: clone and note |
| Brief | normal/medium | fits |
| Claim | small/low | fits |
| MergeVersion | normal/medium | mechanical |
| ConfirmPublish | normal/medium | a check: small/low fits better |
| PostWaiting | small/low | fits |
| FileProblems | small/medium | fits |
| Checkpoint | normal/medium | fits |
| CloseRoot | normal/medium | mechanical |
| Fix | big/medium | fits; high would match "code across files" |
| OpenVersion | normal/medium | fits |
| Review | normal/medium | an adversarial security review ("try to break it": identity, credentials, revocation) is under-tiered; big/high |
| Judge | normal/medium | fits |
| Repair | big/medium | fits |
| Merge | normal/medium | mechanical: small/low |
| Park | normal/medium | a comment: small/low |

There is no `agent.model`, and no state without a tier. No mechanical state is on `big`, so there is no hard fault, but most states keep the root default unexamined.

Path checks:

- No AMBIGUOUS lines.
- The `gen-*` paths and walk-complete check only the route, which is distinct per path.
- smoke, complete and untrusted pin report and progress file contents that set them apart; real-followup also pins the fake tracker's log, for example `!"op":"pr merge","repo":"acme/app","target":"9"`.
- No path pins child-level visits or child counts.

## C9 detail: the real-agent run

Command, run detached:

```
check.sh …/c claude real-followup
```

Result:

- It printed `PASS real-followup (waitingOnHuman)`.
- 24 agent calls were played by claude; `not run by a real agent here: Park Repair`.
- Route: Collect through Claim, Lanes (`Lane:2`), Gather, then PickRelease `publish`, MergeVersion, ConfirmPublish `served`, PickRelease `firstPublish`, PostWaiting, FileProblems, ComposeProgress `rooted`, Checkpoint `noNote`, CloseRoot, `Report:waitingOnHuman`.

`report.md` checked against the outcomes:

- The Waiting on human list comes first: "acme/app version packages acme/app#9: Waiting on human: first publish of @acme/app", with the publish and `npm trust` steps.
- The table has acme/core#4 → #11 (merged) → @acme/core@1.2.1, and acme/app#7 → #8 (merged).
- acme/core#5 is set aside as a duplicate and acme/core#6 for a live claim, each with its reason.
- The issue it filed is acme/app#10.

The fake tracker's `log.jsonl` shows:

- merges of core#11, core#12 (the version PR) and app#8, and no merge of app#9;
- one `issue comment` and one `issue edit` on acme/hub#1;
- `ready-for-human` in `state.json`.

The run ended as expected. The real run had no gate loop, because each lane had one issue.

## Findings

1. **skill, high: the generator does not reach the main chain, and no path runs the three-pass limit.**
   - What happened: the `gen-*` paths stop at Brief ("no schema-minimal output of its agent takes briefed", `a-check.out`), and the generated smoke path ended on `unreadable`. The session took over or hand-wrote 4 paths, against SKILL.md step 5 ("Write no path files from scratch").
   - Session FRICTION: "the generated smoke path ended on `unreadable` after 2 steps: the walk plays agent states only with stand-in cases generated without the earlier states' data, so `Prepare:prepared` never followed `Collect:collected`… nothing generated took the main chain".
   - Fix, in `scripts/static.mjs` and `scripts/shared/`: carry the earlier stand-in outputs (or the route's layer-2 cases) forward when building gen-/walk- paths, and generate a path per loop bound inside spawned children (Lane/Gate `maxPasses`).
   - Fix, in `reference/testing.md`: require taken-over paths to pin `children` and the child visits of the loops the expectations name. Say that a loop bound proved only by a case still needs a path.
2. **skill, medium: the hierarchy is flat and the tiers are defaults.**
   - What happened: a 13-state root and an 11-state Lane, with only two composites. Most agent states inherit normal/medium; Review is under-tiered and Merge, Park and CloseRoot are over.
   - Session FRICTION: "the D5 threshold … is only in `docs/data-scopes.md`; chart.md says 'regroup by shared data' without the number, and asks at the same time to group a root of more than about eight states. The two rules collide for a phase that reads the run's record (`Handoff`): I ungrouped it".
   - Fix, in `reference/chart.md`: give the D5 threshold inline and say which rule wins, for example keep the phase and declare the record as its `inputs`.
   - Fix, in `reference/tables.md`: add a post-chart per-leaf tier pass with these examples (posting, merging and commenting go to small/low; adversarial security review goes to big/high).
3. **skill, medium: noisy static layers hide the one real fault.**
   - What happened: 20 SET FAILS/GAP/DECLINE from impossible generated values, `proof: Lane 0/1 ends`, and 21 CASE FAILS plus `ERROR RULE NO CASE Lane/Park` in `shared-static.txt`. The real fault (UNCHANGED OUTPUT on `event`) was visible only in `shared-static.txt`.
   - Session FRICTION: "layer 2 fills variables holding objects with values no state can write (`item` without `ref`, `releases=["x"]`, `waiting=""`)…"; "the shared layers' errors go only to `logs/check/shared-static.txt`; `check.sh` prints their count and no reason… The one real fault found was there"; "the shared layers do not read a case's `"outputs"`".
   - Fix, in `scripts/cases.mjs`: build object variables from their writer's output schema.
   - Fix, in `scripts/shared/`: read the case's `outputs`.
   - Fix, in `scripts/check.sh`: print the shared ERROR lines.
   - Fix, in `reference/testing.md`: name `shared-static.txt`.
4. **skill, low: a shared chain that judges another state's decision.**
   - What happened: Judge sent the version PR to `needsHuman` over a first publish. Only the real run caught it.
   - Session FRICTION: "nothing in the skill warns that a gate shared by two kinds of work may also judge what a later state decides (here, publishing)".
   - Fix, in `reference/shapes.md`: a shared chain entered by two kinds of work says in its prompt what it does not decide, with one layer-2 case per kind.
5. **skill, low: stand-in `when` cannot match a field.**
   - What happened: a stand-in row's `when` cannot match a nested field, so whole `item` objects were repeated in each row.
   - Session FRICTION: "A dotted path (`item.ref`) would do."
   - Fix, in `scripts/standins.ts`: accept dotted paths.
