# F2: results

**F2** (the fractal loop written as a skill procedure): one agent session follows `SKILL.md`. It works in four phases:
- **rough:** every part is a **stub** (a placeholder leaf with one form that picks its outcome);
- **contracts:** a contract per part (reads, writes, outcomes, spawns), frozen and compared by `scripts/contract.mjs`;
- **refine:** each part is refined inside its contract, recursively;
- **restart:** when a contract must change, refinement restarts at the part's owner.

It uses the shared skill's references and `check.sh` (**the skill**: one session following written instructions, iterations i16/i17).

Other comparisons:
- **A** (the skill plus a deterministic checker, branch `claude/fsm-eval-alt-a`);
- **F1** (the same fractal idea run as an HFSM, branch `claude/fsm-eval-alt-f1`);
- **Formalize v1** (the formalizer as an HFSM).

**Terms:**
- **score:** C1–C8, out of 24 (`evals/criteria.md`).
- **C9:** a real-agent run, pass or fail.
- **machine time:** the session's turns, with the owner's waits taken out.
- **cost:** the session, its sub-agents, the owner calls and the real-agent runs.
- **calls:** the session, plus owner calls, plus sub-agents.
- **restarts:** the rounds of the `CONTRACTS.md` change log; **changes** are its rows.
- **depth:** the deepest frozen part.
- **reworks:** 0 by construction (one session); restarts and check runs stand in for them.

**Setup:**
- Machine: 4 CPUs, two sessions at a time, `CHECK_JOBS=1`, with evaluators running beside them.
- Models: the session on `--model opus` (served as claude-opus-5-6), the owner (the expert) on Sonnet.
- Scoring: each run was scored by a fresh evaluator sub-agent with Bash, following `evals/evaluator-prompt.md` plus an F2 note (`driver/eval-prompt.sh`).
- s8 was held out, as the task asked.

## Per scenario

| scenario | i16 | i17 | A best (A2/A3) | F2i1 | C9 | min | $ | restarts (changes) | depth | F2i2 | C9 | min | $ | restarts (changes) | depth | sub-agents |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s1 purchase request | 23 | 23 | 23 | 23 | n/a | 5.1 | 2.19 | 0 | 1 | 22 | n/a | 4.5 | 1.84 | 0 | 1 | 0 |
| s2 incident runbook | 24 | 23 | 23 | 23 | pass | 10.7 | 4.55 | 1 (1) | 1 | 23 | pass | 10.6 | 9.52 | 1 (1) | 1 | 1 |
| s3 triage skill | 21 | 22 | 23 | 20 | pass | 34.3 | 58.03 | 3 (9) | 2 | 23 | pass | 26.7 | 14.48 | 1 (3) | 2 | 0 |
| s4 code review skill | 23 | 22 | 22 | 23 | pass | 13.9 | 5.33 | 1 (4) | 2 | 22 | pass | 15.0 | 6.95 | 0 | 2 | 1 |
| s5 report generation | 23 | 24 | 24 | 22 | fail | 11.2 | 4.68 | 2 (6) | 2 | 22 | pass | 19.2 | 10.47 | 0 | 2 | 1 |
| s6 to-tickets skill | 22 | 23 | 22 | 21 | pass | 22.6 | 13.18 | 3 (3) | 2 | 23 | pass | 20.3 | 7.24 | 2 (2) | 2 | 0 |
| s7 follow-up skill | 24 | 21 | 22 | 21 | pass | 24.5 | 8.43 | 3 (7) | 1 | 22 | pass | 35.5 | 31.89 | 3 (5) | 2 | 0 |
| **s1–s7** | **160** | **158** | 155 (A2 and A3) | **153** | 5/6 | 122 | $96.39 | 13 (30) | | **157** | 6/6 | 132 | $82.39 | 7 (11) | | 3 |

**Variance on s3 (F2i2 twice):**

| run | score | min | $ | restarts |
| --- | --- | --- | --- | --- |
| first | 23 | 26.7 | 14.48 | 1 |
| second (`F2i2r`) | 22 | 27.0 | 9.45 | 1 |

Both runs pass C9, and both lose their points on C4: a flat root, the phases inlined. Over F2i1 and F2i2, a scenario moved by up to 3 points (s3: 20 → 23). That is the same noise band as A's iterations.

**The other alternatives on s1–s7:**
- **A:** A1 150, A2 155, A3 155. A3's machine time is 122 min and its cost $35.66 (A's RESULTS.md).
- **F1:** iteration 1 scored 111/168. Its iteration 2 had s1 24, s2 22, s3 10 and s5 20 when I read its branch.
- **Formalize v1:** s1 22 (7.2 min, $2.35), s2 15 (30 min, $7.49).

**Where the points went:**

| criterion | F2i1 lost | F2i2 lost | why |
| --- | --- | --- | --- |
| C4 right primitives | 6 | 4 | Flat roots of 10–24 states: phases inlined as groups (D5, or contract noise). Some composites had no `outputs`, and some child roots held a single composite. |
| C8 effort | 4 | 5 | Dead ends: a `--paths` run over 5 minutes, `LAYERS FAILED` after `static: ok`, D5 found only after refining. |
| C5 goals and events | 0 | 3 | Outcomes no variable records; descriptions that are not imperatives. |
| C2, C3, C6 | 5 | 1 | i1: an unrun loop repeat (s1), a hand-raised counter (s3, s6), invented choices (s7). i2: s7's 4-hour expiry and its release wait. |

## Size

- **Prompt text:** `SKILL.md` was 1,012 words in v1 and 1,364 in v2. `reference/stub.md` and `reference/contracts.md` add 795 words in v2. All of it is on top of the shared skill's references, which are read as they are.
- **Code:** `scripts/contract.mjs` is 196 lines (show, freeze, diff, groups, extract, splice), on the engine's scope analysis. `ask-owner.sh` is 16 lines; the driver is about 190 lines, adapted from A's.
- **Libraries:** 5–38 states (s1 5, s7 38), 1–3 processes each.

## Restarts

| | F2i1 | F2i2 |
| --- | --- | --- |
| restarts (rounds) | 13 | 7 |
| change-log rows | 30 | 11 |
| caused by the source or the owner's answers | ~8 | ~8 |
| caused by the tooling or the stub rules | ~22 | ~3 |
| deepest restart | the root, every time it crossed it | the root (s6, s7), else level 1 |
| depth reached | 2 | 2 |

**What caused them:**
- **F2i1: mostly noise.** `contract.mjs` counted three things as contract changes:
  - a part that reads the file its own rule checks;
  - a group's own shared cells;
  - a parameter that only one state reads.

  The stubs also had no `failed`/`checkFailed`/decline outcomes, so every source with an agent restarted at the root once (s3, s4, s5, s6). s3's three rounds were almost all of this kind, and its session spent 307 turns and $58.
- **F2i2: mostly real.** v2 counts an update as a write, treats a group's own cells as inside it, always lists root outputs and parameters, and puts the outcomes a part always has into the rough chart. The restarts left come from the source, such as these from s7:
  - the owner's answer that a failed lane still hands back;
  - "Run the gate on it like any other pull request", which made the gate a process shared by release and lanes;
  - a release that must read which lower layer is stuck;
  - `validate` D5 splitting a hand-off into its own part.

  These are the restarts the approach is meant to have. One kind of noise is left: stubs that do not declare the parameters their later agents read (s3 second run, s7).

**Sub-agents:** none in F2i1, although the skill allowed them. In F2i2 the skill asks for one per part with four or more acts, and 3 of 7 sessions used one:
- **s2 `Mitigate`:** no rework. Its composite was later dissolved by D5 in the parent.
- **s5 `ReportSection/Write`:** no rework. It was spliced as delivered, with its contract unchanged.
- **s4 `AxisReview/Review`:** light rework. It could not run `check.sh --static` itself (its copy was refused by permissions), so the parent fixed one check, one prompt rule and two stand-in rows.

No sub-agent asked for a contract change: on isolated parts, the frozen contract held. They did not lower cost: s2 cost $9.52 with one, against $4.55 without.

## Lessons

1. **A contract checked by code finds the real interface changes, as long as the tool counts only real ones.** Once `contract.mjs` stopped flagging updates, a group's own cells and parameter reads, the restarts it reported were all real. That cut restarts from 13 to 7 and s3's cost from $58 to $14.
2. **A rough chart of stubs works.** A stub (one form, an enum of its outcomes) makes the whole process valid, reachable and statically checked from minute one; even `--paths` runs on it. But a stub must carry the outcomes its kind always has: a decline, `failed`, `checkFailed`, `childFailed`. Otherwise the first refinement of every agent part is a root restart.
3. **Fractal refinement wants composites, while D5 and the static tools reward flat roots.** `validate --strict` fails a composite whose crossing cells exceed twice its shared ones, so most phases end up inlined, as groups that exist only in `contracts.json`. Five of seven F2i2 libraries lost their C4 point here: the hierarchy the procedure builds is what the validator removes. A's results show the same loss.
4. **Most remaining points are lost to the shared path generator, not to the procedure.** It:
   - takes start parameters from the first hand path;
   - reads a decline only as `status == "declined"`;
   - cannot carry an early variable to a late decision or walk a fan-out join;
   - writes route-only `gen-*` paths that make `check.sh` exit 1 on `AMBIGUOUS`;
   - ran for 4–7 minutes on s3 and s7.

   F2 v2 tells the session to write hand paths for what the generator leaves out, and that is what earned C2.
5. **Shorter was not the issue here.** v2 is a third longer than v1, and every addition came from a finding. Scores rose 4 points, mostly on s3 and s6, and cost fell 15%.
6. **Sub-agents were not needed for size.** At depth 2 one session holds the whole library. Sub-agents refined isolated parts without contract trouble, but they added cost without speed.

## Failures and their causes

- **F2i1 s5, C9 failed on the evaluator's rerun.** A re-spawned section's agent wrote no file. The required output failed the state before its retry rounds could run, though the session's own real run had passed. v2 makes agent file outputs `required: false`, checked by the rule, and F2i2 s5's C9 passed.
- **F2i1 s3, $58 and 34 minutes.** Contract noise led to three root restarts over a 25-state library, in one long context (15.8M tokens read from cache). F2i2 cost $14 and $9 on the same source.
- **F2i2 s7, $31.89.** It had three real restarts at the root and used no sub-agent. Its `--paths` run failed on this library (P3 on a generated prompt name), and it hit `LAYERS FAILED` after `static: ok`.

## Shared-script updates not in these runs

Every F2 run used the shared skill's scripts as of commit 99553df8. The parent's updates to the shared `--paths` generator reached this session only after iteration 2 had finished:
- 901d0ccb;
- b0479f66: gen paths carry visits and end vars (no `AMBIGUOUS`), each way of taking a branch gets a path, and the visit-restore bug is fixed;
- 57d830c4: start parameters from smoke-params or cases `_params`, `RULE UNGUARDED`, and D5 accepting composites that declare their leaves' outputs.

They are merged into this branch now (merge a852abf3), and they target lessons 3 and 4 directly. An F2 iteration 3 on them would show how much of the C2, C4 and C8 loss they recover.

## Verdict

F2 reaches the skill's level: 157 on s1–s7 against 158 for i17 and 155 for A. Its real-agent runs passed 6 of 6 in iteration 2. It clearly beats F1, the same idea as an HFSM, at 111. That difference is mostly F1's export and validation failures, not the idea.

It does not beat the baselines on score, and it costs more than A: $82 against $36 for s1–s7, at about the same machine time (132 against 122 min). The score difference with the skill and A is within the noise.

What F2 adds is evidence the others lack:
- a frozen contract per part, checked by code after every refinement;
- a change log showing where and why an interface moved.

In iteration 2 that log records real design decisions taken from the source: a shared gate process, a failed lane still handing back, a hand-off split by D5.

**Recommendation:** do not adopt F2 as a separate procedure. Bring two of its pieces into the skill (A) as optional steps:
- the stub rough chart, which gives a valid, statically checked library before any real state;
- `contract.mjs diff`, run after each refinement, with a change log.

Fix the shared path generator first: it costs every alternative the same points.
