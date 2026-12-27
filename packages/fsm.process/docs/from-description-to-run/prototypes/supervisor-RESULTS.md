# P5 and P6: a supervisor over D's compiler, and replaying its run

[PROTOTYPES.md](../PROTOTYPES.md) P5 and P6, run on branch `claude/fsm-eval-proto-b`. P5 asks whether a supervisor
with one session per sub-process beats D's single writer on a large source. P6 asks whether that run replays to the
same state with no agent.

**Verdicts:**
- **P5: drop** the multi-session supervisor from the formalizer. Keep two of its pieces: the contract check in code,
  and escalation as a routed event.
- **P6: keep** the guarantee and record what it needs. It held on both runs, once four recording faults were fixed.
- **In generated processes: change.** Keep "one owner of a shared decision, recorded in a cell". Do not add an LLM
  supervisor agent by default. Make the compiler own the boundary instead (below).

**Cost:** $15.82 of agent calls in all, under the $20 limit (runs $10.30, evaluations $5.52). Details are under
"Cost".

## What was built

`alternatives/D-compiler/supervisor/` reuses D's writer guide, schema, example, compiler and `check.sh` unchanged:

| file | what it does |
| --- | --- |
| `driver.mjs` | The pipeline as a small state machine: Supervise → Ask → Settle → Parts → (Resolve → Respawn, at most 2 rounds) → Merge → Fix → Final. Every transition is an event in `.rec/events.jsonl`, with the driver's cells (round, each part's status, the escalated and re-spawned parts, the counts). Every agent call is in `.rec/calls.jsonl` with its own cost (a resumed session's cumulative total less its previous one) and the files it changed, whose contents go under `.rec/calls/<n>/`. Modes: `run`, `replay` (P6), and `continue` (go on from a state after a tooling fault is fixed). |
| `merge.mjs` | Joins `top.json` with the parts into one model and checks each part against its contract: the name, the parameters, the ends and their success, a shared write at each export, roles only from the top model, and a spawn only of a contracted process. A contract with no part gets a stub (its parameters and ends, one write of its exports, one decision to each end), so the supervisor and each part can run `compile.ts --check` on their own. |
| `GUIDE.md`, `prompts/` | The contract format, escalation and resolutions; one prompt per call. |
| `stage.mjs`, `eval.sh`, `compare.sh` | Staging into `evals/runs/P5/<scenario>/` (with `LOG.md`, `logs/metrics.json` and `logs/p5/`); D's evaluator with a note on what made the folder; P6's comparison. |

The supervisor and every part ran on opus (served as `claude-opus-5-6`); the expert ran on sonnet. Isolation held:
each agent saw only a copy of the source and of the D folder, inside the run folder. No transcript touches
`evals/`.

## P5: the measures against D4

| | s8 D4 | **s8 P5** | s7 D4 | **s7 P5** |
| --- | --- | --- | --- | --- |
| score (of 24) | 19 | **17** | 17 | **14** |
| C1–C8 | 3 2 1 2 2 3 3 3 | 3 2 1 **1** 2 3 3 **2** | 3 0 2 2 2 3 3 2 | 3 **1** 2 **1** 2 **2** 3 **0** |
| C9 (real agent) | n/a | pass | fail | fail |
| cost | $2.59 | $2.85 (+$0.51 dropped) | $4.66 | $6.93 |
| wall time | 638 s | 437 s (567 s with the dropped call) | 699 s | 759 s |
| machine time (wall less expert waits) | 623 s | 415 s (545 s) | 670 s | 732 s |
| agent time, summed over calls | – | 384 s | – | 981 s |
| agent calls | 3 | 5 (+1 dropped) | 3 | 9 |
| parts (sub-process sessions) | – | 1: Preparation | – | 3 in parallel: Lane, Gate, Release |
| `compile.ts --check` runs, all sessions | 3 | 5 | 5 | 13 |
| escalations | – | 0 | – | 1 (1 question) |
| contract changes | – | 0 | – | 0 |
| contract faults (merge.mjs) | – | 0 | – | 0 |
| integration faults found by the merged check | – | 0 (\*) | – | 1 cause, 7 errors |
| boundary faults the evaluator found after `check: ok` | – | 3 | – | 5 |

(\*) One rule finding sits at the boundary: the rules layer samples the child's `laptop` parameter as absent. D4's
own s8 model shows the same finding under today's checker, so the split did not cause it.

The checker has become stricter since D4 was scored. Rerunning `check.sh` on D4's s8 model now gives rule and
`NEEDED` findings it did not have then. P5 was scored under the stricter checks, so the comparison leans slightly
against P5. The noise measured on reruns is about ±3 on one scenario (ANALYSIS.md). Each drop alone is within that,
but both go the same way.

### What happened on s8

- **The split:** the supervisor made one contract (Preparation, spawned once per team), as D4's writer had. With one
  part there is nothing to run in parallel, and the supervisor costs one extra call (Settle).
- **The part:** it followed its contract exactly and did not escalate.
- **Wall time:** lower than D4's, but only because this run's fix call was short (35 s, against 436 s for D4's).
- **Where it lost:**
  - **C4:** send-back notes reach nobody. The writer guide says a reopened form shows the decision's `reason`, and
    the engine does not show it. This is a compiler and guide fault, not a supervisor one.
  - **C8:** one dead end, caused by the toolchain fault below.
- **The boundary faults the evaluator found:**
  - **Withdrawal falls between the root and the child.** The contract told the part not to model it, and the root
    can do nothing while it waits on its children.
  - **A child's `checkFailed` ends the whole onboarding** through `childFailed`, instead of counting the team as
    unconfirmed.
  - **After a moved date,** a re-spawned IT child orders the laptop again.

### What happened on s7

- **The split:** three contracts, a good one. Lane runs per repository, Gate per pull request (spawned by Lane and
  by Release), and Release per repository.
- **Parallelism:** the parts ran in parallel. The longest took 182 s; the three summed to 438 s.
- **The one escalation came from my tooling.** `merge.mjs` rejected any spawn inside a part, so Release could not
  spawn Gate. Release stopped and escalated instead of guessing, which is the pattern working. The supervisor
  answered from its context in 10 s ($0.14), and the re-spawned Release finished in 5 s ($0.09). Lane hit the same
  fault. It read `merge.mjs` and finished after my mid-run patch landed, so without the patch there would have been
  two escalations.
- **The merged check found one integration fault, from one cause.** The supervisor's `context.md` told both Lane and
  Release to read Gate's exports with `shared["gates/" + key + …]` in an event `set`. The engine forbids a read by
  computed path there (`E1`, 7 errors in 2 parts). The single owner wrote one wrong convention and two parts copied
  it. The parts' own check (`compile.ts --check` on a stubbed model) does not run `validate --strict`, so neither
  part could see it. The supervisor fixed it once, in the fix round.
- **Where it lost:**
  - **C8 = 0:** 13 `compile --check` runs, spread over five sessions. The rubric counts them together, and 13 is
    above its limit of 10. One check run was wasted by the supervisor itself.
  - **C2 = 1:** the same path-generation limits as D4 (no paths inside children, the waiting end dropped).
  - **C4 = 1:** a failed child counts as ended, and boundary values have unchecked formats.
- **The boundary faults the evaluator found:**
  - **`checkout` is doubled.** The root prefixes `workspace` to a path the agent had already made absolute.
  - **`childFailed` is taken as ended.** The contract lists only `finished` and `stopped`.
  - **The waiting file is absent after `checkFailed`.** Gate → Lane and Release → root both read a waiting file
    that a `checkFailed` child never writes.
  - **A waiting release is listed twice:** the decision is split between Release and the root.

### The P5 measure

The measure was: a score above the single session, or equal at lower wall time, and no integration fault left after
the merged check. **It fails on both counts.**

- **Score:** below D4 on both scenarios (−2, −3). P3's single session on s8 is not available on this branch; D4 is
  the comparison the brief gives.
- **Wall time:** lower on s8 only, where there was a single part and a short fix call. Higher on s7, despite three
  parallel parts.
- **Cost:** +10% on s8 (+30% with the dropped call), +49% on s7.
- **Integration faults:** after `check: ok`, the evaluators still found 3 boundary faults on s8 and 5 on s7.

ANALYSIS.md's fourth finding repeats: the more separate LLM sessions, the more is lost at the seams. **The single
owner did not prevent that.** The contracts were followed exactly (0 contract faults, 0 contract changes), and the
faults sit in what a contract does not say:

- **the format of a value** that crosses a boundary (an absolute or relative path);
- **the engine's failure ends** (`failed`, `checkFailed`, `childFailed`), which no contract listed;
- **cross-cutting behaviour** (withdrawal at any point), which the supervisor excluded from the part and the root
  cannot act on;
- **conventions written as prose** in `context.md`, which parts copy faithfully, mistakes included.

**What worked and is worth keeping:**
- **The contract check in code** (`merge.mjs`): cheap and exact.
- **Escalation as an event with a route:** one escalation, answered in 10 s, re-spawning only the part that asked.
  It never turned into a retry loop.
- **Parallel parts:** they cut the parts' wall time to the longest one. On s7 the extra fix work cancelled that out.

## P6: replay determinism

`driver.mjs replay <recorded run> <new folder>` runs the same chart with no agent. Each agent call is replaced by a
stand-in that writes the files the call changed and returns its recorded reply. The code steps run again: the merge,
compile, `check.sh` and the final check, with every generated path run through the engine. `compare.sh` then
compares the two folders. Outputs: [p6/s8-onboarding.txt](p6/s8-onboarding.txt),
[p6/s7-followup-skill.txt](p6/s7-followup-skill.txt).

| | s8 | s7 |
| --- | --- | --- |
| driver events and cells | identical (7) | identical (9) |
| run files (supervisor's files, contracts, parts, answers, merged model, library, paths, check logs) | 179, identical | 226, identical |
| engine traces of the generated paths (states, visits, children, files, vars, instances, forms) | 22, identical | 12, identical |
| engine run store, replayed in the recorded run's own folder | 691 files, identical | 1665 files, 1 debug-console file only in the original |
| engine run store, replayed in another folder | identical | 39 job files differ (below) |

"Identical" means after masking run ids, times, `<n> ms` durations, the store's time stamps and its git commit
hashes. Hosted-run console logs (8 on s8, 10 on s7) differ in how often the console polled. They count as display
only because each one's trace is identical.

**The verdict: the guarantee holds.** It needed four fixes, and each is a requirement for v3.

**What the replay found:**
1. **The replay crashed on s7, which is a finding, not a pass.** Parallel calls are recorded in the order they finish
   (Gate before Lane), and the replay looked them up by position. Fixed: each call is keyed by its number, fixed
   before it starts. v3 needs this for any parallel step: an event names the call or child it belongs to, never its
   place in the log.
2. **The run folder's absolute path enters the run.** It sits in the child jobs' inputs (`checkout`, `skillDir`,
   `processRepo`) and so in their digests. A replay elsewhere then differs in 39 job files. v3 should pass paths
   relative to a run root, or record that root as an input.
3. **Time leaks into the stores:** git commit hashes in the run store, file names stamped by time, and the debug
   console's `control.json`, written only when the console attached. None of these is state, but a byte-for-byte
   comparison needs them masked or kept out of the run's content.
4. **The code version is not recorded.** In both runs I patched the tooling mid-run: `compile.ts` on s8, before
   continuing from Merge, and `merge.mjs` on s7, while Lane ran. No event names the version. The replay matches only
   because it reuses the patched copy. v3 should put a hash of the formalizer's code and the compiler in every
   event.

**Decisions that changed the result but are in no cell or event:**
1. **The tooling's version** (point 4).
2. **s8's second fix call worked from memory.** The supervisor "reapplied my earlier fixes", drawing on the dropped
   first fix call, whose files had been thrown away. The replay reproduces it only because the second call's output
   is recorded. A fresh session resumed from the recorded state would not have that knowledge. The fact lives only in
   the agent's conversation.
3. **Lane's outcome on s7 depended on a change outside it.** It saw the merge check fail, read `merge.mjs`, and
   finished because I patched the file meanwhile. No event records that patch.
4. **The fix round's decisions are recorded but have no owner.** Both supervisors changed only
   `merged/model.json`, and said so: "`top.json` and the parts do not have these fixes, so re-merging them would lose
   the changes." Any later re-spawn or re-merge would silently drop them. This breaks REDESIGN's rule 1 inside the
   formalizer itself.

Everything else the supervisor decided is in a recorded file: the split and the contracts (`contracts.json`), the
roles and the root (`top.json`), the conventions (`context.md`), the owner's answers (`answers.json`, and `answers`
in `top.json`: 4 on s8, 7 on s7), the escalation (`escalation.json`, also kept under `logs/p5/escalations/`) and the
answer to it (`resolutions.json`). The driver's own decisions (who escalated, who is re-spawned, the round) are in
its event cells.

## What should change in REDESIGN.md's supervisor section

1. **No multi-session supervisor in the formalizer.** One `Model` session writes the whole model, as D's writer does.
   It already holds the whole source and every boundary.
2. **Keep from P5:**
   - **The contract check, run by code on the one model:** each spawn's parameters, ends and shared exports against
     the child's declaration.
   - **Escalation as a routed event,** for the owner's questions.
   - If a source is ever too large for one session, split it by sub-process with these contracts. But first move into
     the schema and compiler what P5 shows prose cannot carry (point 3).
3. **The boundary belongs to the compiler, not to an agent.** Each fault the evaluators found at a boundary is a rule
   the compiler can own:
   - **A join handles the engine's failure ends.** A child ending `failed`, `checkFailed` or `childFailed` is never
     "done" (s7). Every contract lists them, and the parent routes them (rules 2 and 5).
   - **A value crossing a boundary has a checked format** (absolute or relative, a schema), checked where it is
     written (rule 3; s7's doubled `checkout`).
   - **An export is written on every end,** the engine's failure ends included, or the caller handles it being absent
     (rule 4; s7's waiting files).
   - **A child's export is read only where the engine allows it** (a write or a spawn step), and the compiler
     generates that read. `context.md` should not describe it (s7's `E1`).
   - **Cross-cutting behaviour has one owner in the chart.** "Cancel at any point" is a parent-level interrupt the
     compiler places on every waiting leaf, children included. No contract should leave it out (s8).
4. **Findings are fixed where they are owned.** A finding in a child goes back to that child's owner, and the merged
   artefact is regenerated, never patched. In a one-session formalizer this is automatic. With parts, the fix round
   must edit `top.json` or `part.json` and re-merge.
5. **In generated processes:** keep "the supervisor is the state at the common parent that owns the shared cells".
   Make its decisions the compiler's rules (point 3) or a person's form. Add an agent with the global context only
   where a child's question needs judgement. P5 gives no evidence that an LLM supervisor beats compiled rules at a
   boundary.
6. **What keeps the FSM guarantee** (from P6), added to that paragraph:
   - each recorded call or child is keyed by identity, not by order;
   - paths are relative to a run root;
   - every event carries a hash of the code that ran;
   - an agent's knowledge from a call whose outputs were discarded is not trusted: re-run from the recorded state
     with a fresh session, or record what it brings in.
7. **What the engine needs:** unchanged. The `escalated` end, re-spawning with new parameters, and a resumable session
   with per-call cost were all used here, the last through the driver.

## Toolchain faults found on the way

- **D's compiler did not write `scripted/standins.gen.json`.** The skill's stand-in player has imported it since the
  merged branch, so every model with an agent step failed `validate`. D4's s8 model has no agent step, which hid the
  fault. P5 s8's first fix call diagnosed it correctly and stopped. It is fixed in `compiler/compile.ts`, which now
  writes `{}`. The run went on from Merge (`driver.mjs continue`): the dropped call's records are under
  `logs/p5/dropped/`, and its $0.51 is counted in the cost.
- **`merge.mjs` rejected a part's spawn of a contracted process** (s7). This was my fault, fixed while Lane ran, and
  it caused the one escalation.
- **The first replay crashed on parallel calls** (P6, point 1).

## Cost

| item | cost |
| --- | --- |
| s8 run: supervise $1.04, expert $0.11, settle $0.42, part $0.65, fix $0.51 (dropped), fix $0.64 | $3.37 |
| s8 evaluation | $2.24 |
| s7 run: supervise $1.17, expert $0.12, settle $0.29, three parts $3.49, resolve $0.14, re-spawn $0.09, fix $1.61 | $6.93 |
| s7 evaluation | $3.28 |
| **total** | **$15.82** |

P6 and the driver's smoke tests (a fake `claude` on the path) cost nothing.

## Where everything is

- Runs: `evals/runs/P5/s8-onboarding/`, `evals/runs/P5/s7-followup-skill/`. Each has `evaluation.md`, `LOG.md`,
  `logs/metrics.json`, and `logs/p5/` (events, calls, the supervisor's files, the parts, the escalations, the
  transcripts, the dropped records).
- The recorded runs, with their full `.rec` (every call's files), are in the session's scratch folder and are not
  committed. Their events, calls and file lists are in `logs/p5/`.
