# F1 (the fractal loop as an HFSM formalizer): results

**F1** (**fractal**: rough parts with contracts, then each part refined by the same child process, recursively, with contract changes sent up to the level that owns the contract) is described in `README.md`. This file compares it with the baselines:

- **skill**: one agent session following written instructions; iterations i16 and i17.
- **Formalize v1 / v1.2**: the earlier HFSM formalizer of fixed stages.
- **alternatives A–D**: the sibling sessions, read from their branches on 2026-12-26.

**Terms:**

| Term | Meaning |
|---|---|
| score | C1–C8, out of 24 (`evals/criteria.md`) |
| C9 | a real-agent run (pass/fail, not in the score) |
| machine time | `machineSec`: wall time less the expert's waits, which still includes waits for a free `claude` slot |
| calls | agent calls of the run (`claude -p` through the engine) |
| reworks | calls of a stage after its first |
| restart | one contract-change proposal by a part |
| level | a depth of refinement: 0 is the root, n is `Part<n>` |
| slot wait | time spent waiting for one of the 3 machine-wide `claude` slots (`harness/bin/claude`) |

Machine: 4 CPUs, at most 2 formalizer runs and 3 `claude` processes at once, with evaluators running beside them.

**Tags:**

| Tag | Library | Checker scripts |
|---|---|---|
| F1i1 | first build | the shared checker as of 99553df8 |
| F1i2 | after iteration 1's fixes | merged checker b0479f66 |
| F1i2b | the same as F1i2, a second run of s3 (variance) | b0479f66 |
| F1i3 | adds the merge-time tidy and a stricter Verify | the parent's 57d830c4, frozen copy (s1, s3, s5) |
| F1i3r | s3 again on the final library (all of F1i3's fixes) | 57d830c4 |

Every run is scored by a fresh evaluator sub-agent following `evals/evaluator-prompt.md`, plus F1's note (`harness/eval-prompt.sh`). The one exception is F1i1/s7, which failed before any library existed (self-scored 0).

## Per scenario

| scenario | skill i16 | skill i17 | v1 / v1.2 | A2 | B2 | C1 | D1 | **F1i1** | F1i1 C9 | F1i1 time, cost | **F1i2** | F1i2 C9 | F1i2 time, cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| s1 purchase request | 23 | 23 | 22 / – | 23 | 24 | 21 | 23 | **22** | n/a | 5.4 min, $0.84 | **24** | n/a | 5.0 min, $1.33 |
| s2 incident runbook | 24 | 23 | 15 / – | 23 | 22 | 20 | 16 | **20** | pass | 12.0 min, $2.42 | **22** | pass | 9.8 min, $2.99 |
| s3 triage skill | 21 | 22 | – / 15 | 23 | 21 | 20 | 16 | **18** | pass | 24.5 min, $7.17 | **10** (F1i2b: **15**) | fail (F1i2b: pass) | 33.0 min, $12.02 (29.9 min, $9.04) |
| s4 code review skill | 23 | 22 | 12 / 14 | 22 | 24 | 21 | 22 | **17** | pass | 45.3 min, $1.83 | **18** | fail | 25.0 min, $6.90 |
| s5 report generation | 23 | 24 | 23 / – | 21 | 23 | 20 | 21 | **22** | pass | 14.8 min, $2.52 | **20** | pass | 17.3 min, $2.77 |
| s6 to-tickets skill | 22 | 23 | – | 22 | 22 | 20 | 18 | **12** | fail | 11.4 min, $2.14 | **17** | pass | 14.9 min, $4.09 |
| s7 follow-up skill | 24 | 21 | – | 21 | 18 | 18 | 11 | **0** | – | failed at 1.6 min, $0.41 | **9** | fail | 47.4 min, $16.95 |
| **total (s1–s7, of 168)** | 160 | 158 | | 155 | 154 | 140 | 127 | **111** | | 115 min, $17.33 | **120** | | 152 min, $47.05 |

s8 is held out, as the variant's brief asks. The baselines are those runs' own evaluations: v1.2 from `claude/quirky-bohr-jqqi84`, A2 from A's RESULTS.md, and B2, C1 and D1 from their branches' `evaluation.json`.

### Variance and iteration 3

**s3 five times** (the triage skill, the hardest source):

| tag | score | C9 | end | why |
|---|---|---|---|---|
| F1i1 | 18 | pass | formalized | the generator made 1 of 10 ends |
| F1i2 | 10 | fail | unverified | a stale prompt (P3) |
| F1i2b | 15 | pass | formalized | 1 of 12 ends |
| F1i3 | 8 | fail | unverified | stale stand-in modules and prompts, required root outputs |
| F1i3r | 17 | fail | unverified | 8 of 10 ends; C9 ran on no fixture |

The spread is 8–18 on one source: F1 is not stable on s3. Each low run is a different integration fault, found by an evaluator and fixed in code afterwards. The rough plans varied too (3, 5, 5, 5 and 6 parts), and so did the restarts (1, 2, 4, 2, 1).

**Iteration 3 (F1i3, s1, s3, s5; the parent's checker 57d830c4):**

| | s1 | s3 | s5 | sum |
|---|---|---|---|---|
| F1i1 | 22 | 18 | 22 | 62 |
| F1i2 | 24 | 10 (F1i2b 15) | 20 | 54 (59) |
| F1i3 | 24 | 8 (F1i3r 17) | 19 | 51 (60) |

**F1i3 is not a clean version.** Three fixes landed while it ran:
- the tidy treating an inherited `agent` as an agent state;
- removing files an earlier merge wrote, and making root outputs optional;
- the final check re-copying stale stand-in modules.

F1i3/s3 ran before all three. F1i3r/s3 ran after all three, and F1i3/s5 after the first two. On these three sources the score did not improve after iteration 1. The fixes removed failure modes, but each run on s3 found a new one. By the brief's rule ("stop when the score no longer improves") the iterations stop here.

### Run detail

Columns: score, C9, end, machine minutes, cost, calls, reworks, restarts by level, depth reached, root parts, composites flattened, slot wait (`harness/table.py`).

| tag | scenario | score | C9 | end | machine min | cost $ | calls | reworks | restarts (level: n) | depth | parts | flattened | slot wait s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| F1i1 | s1 | 22 | n/a | formalized | 5.4 | 0.84 | 5 | 0 | 0 | 1 | 1 | 0 | 0 |
| F1i1 | s2 | 20 | pass | formalized | 12.0 | 2.42 | 8 | 1 | 0: 1 | 1 | 1 | 0 | 0 |
| F1i1 | s3 | 18 | pass | formalized | 24.5 | 7.17 | 16 | 2 | 0: 1 | 1 | 3 | 1 | 333 |
| F1i1 | s4 | 17 | pass | formalized | 45.3 | 1.83 | 5 | 0 | 0 | 1 | 1 | 0 | 0 |
| F1i1 | s5 | 22 | pass | formalized | 14.8 | 2.52 | 8 | 1 | 0 | 1 | 2 | 0 | 0 |
| F1i1 | s6 | 12 | fail | formalized | 11.4 | 2.14 | 7 | 1 | 0 | 1 | 1 | 0 | 0 |
| F1i1 | s7 | 0 | n/a | failed | 1.6 | 0.41 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| F1i2 | s1 | 24 | n/a | formalized | 5.0 | 1.33 | 7 | 0 | 0: 1 | 1 | 1 | 0 | 0 |
| F1i2 | s2 | 22 | pass | formalized | 9.8 | 2.99 | 9 | 1 | 0 | 1 | 3 | 1 | 129 |
| F1i2 | s3 | 10 | fail | unverified | 33.0 | 12.02 | 23 | 2 | 0: 2 | 1 | 5 | 1 | 1272 |
| F1i2 | s4 | 18 | fail | formalized | 25.0 | 6.9 | 17 | 3 | 0: 2 | 1 | 3 | 0 | 599 |
| F1i2 | s5 | 20 | pass | formalized | 17.3 | 2.77 | 10 | 1 | 0: 1 | 1 | 2 | 0 | 227 |
| F1i2 | s6 | 17 | pass | formalized | 14.9 | 4.09 | 10 | 3 | 0 | 1 | 2 | 2 | 20 |
| F1i2 | s7 | 9 | fail | unverified | 47.4 | 16.95 | 24 | 5 | 0: 1 | 2 | 5 | 0 | 1277 |
| F1i2b | s3 | 15 | pass | formalized | 29.9 | 9.04 | 17 | 2 | 0: 4 | 1 | 5 | 2 | 1238 |
| F1i3 | s1 | 24 | n/a | formalized | 4.7 | 0.96 | 5 | 0 | 0 | 1 | 1 | 0 | 0 |
| F1i3 | s3 | 8 | fail | unverified | 48.3 | 12.62 | 24 | 2 | 0: 2 | 1 | 5 | 0 | 1985 |
| F1i3 | s5 | 19 | pass | formalized | 16.4 | 2.44 | 8 | 0 | 0: 1 | 1 | 2 | 1 | 395 |
| F1i3r | s3 | 17 | fail | unverified | 52.5 | 9.36 | 18 | 3 | 0: 1 | 1 | 6 | 2 | 858 |

## The fractal measures

**Per level** (`logs/levels.json`, `logs/f1.json`, `logs/restarts.json`):

| | F1i1 | F1i2 |
|---|---|---|
| depth reached | 1 in every run | 1, except s7, which reached 2 (one sub-part) |
| root parts | 1, 1, 3, 1, 2, 1 (s1–s6) | 1, 3, 5, 3, 2, 2, 5 (s1–s7) |
| restarts (proposals) | 2 runs, 1 each, all at level 0 | 6 of 8 runs, 1 to 4 each; 12 in all, all from level 1 to level 0 |
| escalations (level n → n−1 → n−2) | 0 | 0 |
| contract rounds per level | 1–2 at the root | 1–3 at the root |
| re-refinements (Part1 instances less parts) | 0–6 | 1–11 |
| what a re-refinement was for | mostly Verify (final-check faults sent back) | Verify rounds (1–2 per run) more than restarts |

**What the restarts asked for.** 12 of the 14 were `addExit` for a declined, withheld or expired form that the rough plan gave no exit:
- s1: `cancelled`;
- s3: `directionDeclined`, `conflictUnresolved`, `cancelled`, `directionWithheld`, `choiceWithheld`, `notConfirmed`;
- s4: `fixedPointDeclined`;
- s7: `partlyPrepared`, `noLaneLeft`.

The other two:
- s2: `removeInput ackMinutes`. Rough had made a fixed duration a parameter.
- s4: `makeRootOutputOptional report.md`.

Root Revise accepted about half of them and rejected the rest with a reason, for example s1's `cancelled`: "anyone rejects it" already covers a decline. **The loop did what it was built for.** A part that could not keep its contract never changed it silently. The level owning the contract decided, and every restart is logged with who asked, what and why.

**Escalation never happened in a real run.** Only the scripted self-run exercised it: level 2 proposed, level 1 escalated, the root revised. Real parts rarely had sub-parts. Rough plans were coarse at the top (1–5 parts), and the drafts preferred to detail a part themselves rather than leave placeholders. Only s7 (F1i2) reached depth 2, with one sub-part.

**Does contract-first isolation let parts be refined in parallel without rework?** Partly.
- **The parallelism is real.** Each run refines all its parts in one wave: up to 5 Part1 drafts at once, against v1.2's Detail per phase. The 3-slot `claude` limit made those waves queue: slot waits were 20–1,277 s per run, up to 43% of machine time on s3 and s7.
- **The rework is about the same as v1.2's Plan → Detail → Merge.** Re-refinement came from two causes:
  1. a contract a part could not keep, almost always a missing decline exit, which a better rough prompt would have prevented;
  2. faults that showed up only in the merged library: undeclared shared files, stale prompts, a required output a decline skips, ends the generator could not reach.

  The second cause is the larger one. Isolation by contract does not prove that the merged library is valid, runnable or coverable, because these are properties of the whole.
- **A re-refinement costs a whole part**: a normal/high Draft of 2–10 minutes. On s3 that was 11 extra Part1 instances: $10.35 of $12.02, at level 1.

**Does the fractal recursion give a better hierarchy?**
- **Every evaluator judged the parts to be real phases that share data.** Examples: s3's Select/Evaluate/Apply, s4's PinFixedPoint/FindSpec/ReviewAxes, and s5's Outline/Report, each with outputs flowing up.
- **The merge's `flattenD5` dissolved the parts that hide no data**, 0–2 per run. So the result has fewer D5 warnings than v1.2 by construction: no run ended with a data-scope warning (once file cells were declared, F1i2).
- **The flattening has a price.** Two evaluators (s6, F1i2b/s3) noted that it removed real phases. Their agents then lose the phase's description from "Where this state sits".
- **C4 (right primitives, hierarchy included)** averaged 2.4 in F1i2 and 2.1 in F1i1, against A2's typical 2–3. There is no clear gain.

## Where the points went (F1i2, 8 runs, s1–s7 and s3 again)

| criterion | lost | why |
|---|---|---|
| C2 every path runs | 15 of 21 (2 more on s3b) | **The main loss.** F1 writes no paths: the shared generator (`check.sh --static --paths`) does. It stalls on start parameters it cannot vary (s3's `labels`, s4's `repository`), on loops an agent decides (s5's fix rounds), on timers (s2) and on cross-field rules (s6). Evaluators showed the charts right with hand paths on s2, s4, s5 and s6. The brief forbids agents writing end-to-end paths, so F1 had no fallback. |
| C1, C7 | 12 | F1i2/s3 and s7: a stale prompt (P3, a validator error) left by a renamed state blocked the whole check. Now `tidyProcess` plus removal of files an earlier merge wrote (F1i3). |
| C4–C6 | 3–4 each | Required outputs a decline skips; `set`s without `has()`; root outputs missing; tiers slightly high. |
| C8 effort | 8 | Re-refinement rounds; machine time 1.2–2× the skill's on the larger sources. |

## Size

| | F1 | Formalize v1.2 | skill |
|---|---|---|---|
| prompt words | 2,009 (7 prompts) | 15,464 | 11,186 (Markdown) |
| own code lines | 1,082 (`lib/f1.ts` 352, handlers and triggers 436, tools 92, build 202) plus `merge.ts` 593, reused unchanged | 3,348 | 2,233 scripts |
| states | Fractal 13; Part1/Part2 10; Part3 5 | 7 processes | – |
| harness lines | `run-f1.sh`, `levels.mjs`, `table.py`, `eval-prompt.sh`, slot shim: about 200 | | |

## Lessons

1. **The loop holds; its weak point is the first cut.** Rough with big/high in one call was fast (21–97 s) and cheap ($0.17–0.48), and its parts matched the source's phases. But it routinely left out decline exits, which then cost a restart round each. A code check in `skeleton.mjs` would catch this before any refinement: every role with a form needs an exit for its decline.
2. **Contracts isolate drafting, not integration.** Most rework came after the merge. Merge-level code fixes are cheap and certain, and every one of them paid off:
   - declaring shared files;
   - dropping stale prompts;
   - optional outputs for forms and agents;
   - flattening.

   A part cannot fix a merge-level fault, and sending one back to it wasted a whole re-refinement (s6 in F1i1).
3. **Never let a check end `formalized` on a library nobody ran.** F1i1 did so on s4 and s6 (Check timed out, or `--paths` was blocked). F1i2 ended `unverified` when errors were left. F1i3 also treats uncovered ends as unresolved.
4. **Required outputs in the formalizer's own chart are a failure mode.** F1i1/s7 died because one agent returned no `event` claim. All agent outputs are now optional and checked by the triggers.
5. **The fractal's distinguishing work was rare in practice.** Depth beyond 1 happened once and escalation never. Most sources here are one to five phases of under 15 states each: a part is usually small enough to draft directly. The machinery pays for itself only on large sources, s7 being the one that used it.
6. **Path coverage, not chart quality, decides the score** for any formalizer that relies on the shared generator. F1's charts were judged faithful (C3 3 in 10 of 18 evaluated runs) while C2 was 0–1 in 13 of 18.
7. **Parallel parts need parallel capacity.** Waves of 3–5 drafts under a 3-slot limit, beside another run, spent up to 43% of a run waiting.

## Verdict

**The fractal loop works as an HFSM, but it does not beat the skill or the best alternatives on these sources, and it is not yet stable.**

- **Score.** Iteration 2 scored 120/168 on s1–s7: below the skill (i16 160, i17 158), A2 155, B2 154, C1 140 and D1 127. It is still a clear gain over Formalize v1/v1.2 where those ran (s2 15, s3 15, s4 12–14).
- **Simple sources.** On s1 F1 reaches 24 in 5 minutes for about $1. That is better than every baseline in time and cost, and as good in score. s2 and s5 are close to the skill (20–22).
- **Complex sources.** On s3, s4, s6 and s7 it loses 5–15 points.
  - **Path coverage, mainly.** The shared generator cannot reach the main ends, and the brief does not allow F1 to write paths itself.
  - **Integration faults**, which contract isolation does not catch.
- **Cost.** $1–17 per run. Machine time is 5–53 min, 1.2–2× the skill's on large sources, and up to 43% of it is waiting for a free `claude` slot.
- **The owner's idea held as a control structure.**
  - Rough contracts isolated the parts, so they were refined in parallel.
  - Contract changes went up to the owning level and came back down, logged, every time.
  - Every part ended in a validated fragment.
- **But on these sources the recursion was mostly shallow.**
  - Depth 2 happened once, and escalation never in a real run.
  - Most of its restarts asked for exits a better first cut would have had.
  - Most rework came from faults visible only in the whole library.

**Recommendation.** Keep the fractal shape for large sources with many phases: s7-sized and above, where parts are drafted in parallel and depth is used. Add three things:
1. **A decline-exit check on the rough plan (code).** It would have removed most restarts.
2. **A whole-library integration pass after every merge (code).** Tidy, stale files, required outputs, shared files. All of these proved cheap and certain; they should run before any agent is asked to fix anything.
3. **An F1-owned path step for the ends the generator cannot reach**, with fixture params for outside resources. Without it, C2 caps the score whatever the chart's quality.

For small sources, a single session (the skill, or B's hybrid) remains simpler and as good.

## Failures and their causes

| run | failure | cause | fix |
|---|---|---|---|
| F1i1/s7 | ended `failed` at Rough, nothing exported | required `event` output not returned | agent outputs optional (F1i2) |
| F1i1/s4 | Check timed out (path generator ran 12+ min), ended `formalized` with no paths | generator stall; Check had no bound | `timeout` on `--paths`, then `--static` alone (F1i2) |
| F1i1/s6 | strict D1 on three shared files stopped `--paths`; ended `formalized` | `declareSharedCells` covers variables only | `declareSharedFiles` (F1i2); `unverified` end |
| F1i2/s3 | P3 stale prompt: validate fails, 3/37 states reached, `unverified` | a part renamed a state and its old prompt was kept | `tidyProcess` (F1i3) |
| F1i2/s7 | P3 and P4 left, `unverified` | the same, plus a leaf with a prompt and no output | `tidyProcess` (P3) in F1i3; P4 open |
| F1i2/s4 | C9 fail | generated paths set no `repository` | open (generator; an F1 fixture-params step) |
| F1i3/s3 | P3 and P6 from stand-in modules final-check had kept from an earlier round; required root outputs failed every end | final-check copied modules back each round; `rootOutputs` keeps the plan's outputs required | final check removes the modules first; root outputs optional (F1i3r) |
| F1i3r/s3 | C9 fail; 2 of 10 ends not generated; `unverified` | no fixture tracker or `request` param; the lifted `Apply` composite's agent tools were lost by `flattenD5`; gaps sent back only in round 0, which a validator error used up | `flattenD5` keeps the composite's agent block (committed after the run, not measured); the rest open |

## Files

- Runs and evaluations: `evals/runs/F1i1/`, `F1i2/`, `F1i2b/`, `F1i3/`. Each has an `evaluation.md` and `evaluation.json`. Under `logs/` it has `metrics.json`, `levels.json`, `restarts.json`, `f1.json`, `merge.json`, the expert's form and answers, and the engine history.
- The approach: `README.md`, `src/` and `processes/`.
