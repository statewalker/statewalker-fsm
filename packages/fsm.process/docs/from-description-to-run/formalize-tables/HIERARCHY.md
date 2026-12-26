# Formalize by phases: hierarchy, top-down design, parallel detail

This study was done on 2026-12-26 on fz5's libraries (s1 purchase request, s3 triage skill, s5 report generation). The prototypes ran on s3. Scripts, prompts, call logs and every library built are in `scratchpad/hier/`:
- `analysis/`: path segmentation and covers;
- `q1/`: the phased test library;
- `q2/`: the design variants, with `tools/` (split, slice, harness, merge, quality), `prompts/`, `P/`, `L/`, `H/`, `T/` (model tiers) and `J/` (the judge).

Models: Opus 5.6 unless stated otherwise. Each `claude -p` call is timed from spawn to exit.

## 1. Do coarse phases reduce the number of paths?

**No.**

A flat path crosses every phase, so it covers one route of each phase at once. Splitting the library into phases means testing each phase alone, every route inside it, then the top level with each phase as a black box. The flat minimum is therefore at least the largest phase minimum, while the phased count is the *sum* of the phase minimums plus the top-level paths.

Phases shrink the **steps** instead: the lengths of the paths, what each run executes.

**Method.** Each fz5 trace was cut into phase visits:
- s3: by the composites;
- s1 and s5: by a phase map (s1: Request, Approval, Close; s5: Plan, Write, Finish, and the Section child).

A greedy cover kept what the library's paths cover:
- **flat:** every state/event pair, every end, and every loop taken twice;
- **phased:** in each phase, its pairs, exits and loops; at the top, every phase exit, every adjacency of phase exits, and every end.

| scenario | fz5 paths (steps) | flat minimum | phase paths | top paths (distinct top routes) | phased total |
|---|---|---|---|---|---|
| s1 | 14 (71) | 9 (44) | 11 (28) | 6 (16) of 7 | **17 (44)** |
| s3 Triage | 75 (962) | 40 (450) | 52 (224) | 23 (59) of 36 | **75 (283)** |
| s5 | 34 (267) | 19 (142) | 19 (71) | 11 (22) of 13 | **30 (93)** |

- s3 leaves out ItemRoles' 8 paths. Its six phase minimums are Prepare 7, ShowItems 4, Evaluate 11, Shape 8, Override 6 and ApplyOutcome 16.
- The fz5 libraries hold about twice their flat minimum. The extra paths are the generated `bound-*`/`sendback-*` paths and data variants.

**What phases do buy:**
- **Fewer steps:** 37–63% fewer than the flat minimum on s3 and s5; none on s1.
- **Local tests:** each `bound-*`/`sendback-*` path runs in its own phase.
- **Cheap reruns:** a change to one phase reruns only that phase's paths and the top level.

**What decomposition loses: cross-phase data.** The top level routes on exits only. Data from one phase can change a route in a later phase:
- RouteOutcome in s3's ApplyOutcome picks its route from `category`, `targetRole` and `wontfixReason`, which Evaluate or Override set;
- Shape reads `askedQuestions`, which Prepare sets.

The contracts are wide. In s3, ApplyOutcome reads 16 variables from upstream (`split.mjs`). To keep these interactions covered:
- each phase gets one path per value of an upstream input that changes its route (rule 4 of the phase prompt);
- the phase's stand-in carries those values at the top level;
- a code contract check (§3) tests that every value a phase reads is produced upstream on every route that reaches it.

What remains untested is a combination of two upstream values that only matters together. In s3, none outside ApplyOutcome.

### Prototype: s3 split into phases (`q1/`)

Code split fz5's Triage chart (`split.mjs`) into six phases, unchanged. Each phase is wrapped in a harness process `<Phase>Alone`: a `Seed` leaf sets the upstream variables from parameters `in_<var>`, then the phase runs, and each phase exit ends the run.

The phase paths are the cover-selected flat segments:
- the seeds are the variables at the phase's entry, recorded by a probe run of the flat path with that phase replaced by a leaf that writes `vars`;
- each path keeps the flat path's answers that belong to the phase, and its checks on what the phase writes.

The top-level library replaces each phase by a stand-in leaf whose rules read `params.stubs.<Phase>[visit-1]` (exit and handed-up variables).

| | paths | `check.sh` | passing | leaf state/event pairs covered |
|---|---|---|---|---|
| flat fz5 (`CHECK_LIMIT=60`) | 83 | 59.5 s, one run | 83 | 106 |
| phased: 6 phases + top | 52 + 21 = **73** | 7 runs, 106 s in all; the longest is the top, 27 s | 66 of 73 | 100 of 106 |

The 7 failures are all seeding failures, and they make the case for the engine change:
- seeding a variable the phase itself rewrites (`stateRoles` in Evaluate) breaks the rule "a first visit must change every required output";
- leaving it unseeded makes `vars.priorNotes` fail with "No such key".

Two seeding policies gave Shape 8/8 with Evaluate 3/11, or Shape 4/8 with Evaluate 8/11. Each path needs its own set of initial variables, with the others left unset. A harness-wide Seed leaf cannot give that.

The phased run takes longer in all (seven runs, each with its own fixed cost), but a change to Shape reruns 11 s plus the top's 27 s instead of 60 s.

### What the engine and `check.sh` lack

| need | today | missing |
|---|---|---|
| A phase alone | A child process runs as root with `params` (s5's `ReportSection` paths). A composite needs a generated harness process. | `"start": { "state": "Shape", "vars": {…} }` in a path file: `move` and `edit` exist in `src/core/engine.ts` but not in the CLI. The vars set must leave the other variables unset. |
| A phase as a black box | Only agent states have stand-ins. | A stand-in for a composite or a spawned child: `"stubs": { "Shape": [{ "exit": "shaped", "vars": {…} }] }` per path, played on the composite's entry. I generated stub leaves instead. |
| Several libraries per work folder | One `processes/` per `check.sh` run. | `check.sh <work> --process <Name>` over a shared fixture folder, so the phase harnesses need no copies of the fixtures and stand-ins. |
| Contract check | none | Tests that each phase's inputs are produced on every route that reaches it. `merge.mjs` does this by code. |

## 2. Top-down Formalize: three variants against one Chart

All the variants ran on s3, the scenario whose fz5 Chart call alone took 455 s.

- **P (phases):** one Plan call writes `plan.json`: phases, exits, the variables handed between them, roles, ends, `seams`. Then, in parallel, one Detail call per phase writes its composite, tables and prompts. Each Detail call sees the plan, a `context.json` (its contract and its siblings) and only its slice of the source and of fz5's model (`slice.mjs`). It validates through the harness. `merge.mjs` assembles the root and reports seam findings.
- **L (workflows and lifecycles):** as P, but the first call first lists the candidate workflows and lifecycles, their interactions, and which workflow step drives each lifecycle transition (`candidates.json`).
- **H (hypothesis):** from the source text alone, with no model stages:
  1. one call writes the roles, entities, outcomes and models (`hypothesis.json`) and the plan;
  2. one call per phase, in parallel, models its **happy path only**;
  3. a merge by code, then one Gaps call that sees everything and writes `plan2.json` and a work list per phase (25 interactions, 69 items: data 21, outcomes 15, unhappy 10, loops 6, declines 6, events 2);
  4. one Refine call per phase, in parallel;
  5. a second merge.

P and L reuse fz5's model files (Inventory, Cast, Data, Outside: 8 Sonnet calls, 247 s, $1.60, counted below). They replace ListStates, Events and Chart.

| | fz5: States + Events + Chart | P | L | H |
|---|---|---|---|---|
| calls (design only) | 8 + 6 | 8 + 1 + 8 | 8 + 1 + 9 | 1 + 7 + 1 + 7 |
| critical path | 1182 s (247 + 324 + 108 + 503) | **620 s** (247 + 134 + 239) | **621 s** (247 + 169 + 205) | 685 s (110 + 81 + 232 + 262) |
| serial sum of calls | 1182 s | 1564 s | 1671 s | 2180 s |
| cost | $7.07 | $9.68 | $10.07 | $12.87 |
| output tokens | 173k | 203k | 209k | 245k |
| merged library validates | yes | yes | yes | yes (happy-only: yes, with 9 exits unreached) |
| seams found by code | — | 1 (duplicate `ReadItem`) | 1 (duplicate `ReadItem`) | 9 exits missing → 2 duplicate keys after Refine |
| composites / leaves / rules | 6+1 process / 39 / 83 | 8 / 58 / 120 | 9 / 57 / 123 | 7 / 42 / 110 (happy: 16 / 18) |
| judge, 47 source items: yes / partly / no | 35 / 10 / 2 | **39 / 4 / 4** | 36 / 10 / **1** | 37 / 6 / 4 (happy: 16 / 10 / 21) |

The judge was one Sonnet call (`J/`, $0.31). It marked each step, decision, end, wait, loop and rule of fz5's inventory against a summary of each chart, and named up to five invented behaviours and five seams per chart. A single judge is noisy, so read the scores as "on a par with fz5", not as a ranking.

**Quality.**
- The three variants are as faithful as fz5's single Chart, but **50% larger** (57–58 leaves against 39). Each Detail call models its phase's slice fully, and the phases overlap at the seams.
- The judge's seams are the same in every variant: two calls each do one step (P and L read the item twice; L posts the comment in both Apply and Close; H's ConfirmMove appears in three phases; an unusual transition is judged twice).
- fz5's seams are of another kind: steps no state applies (the category is chosen but never set) and the undriven ItemRoles.

**The lost ItemRoles point is prevented by the plan, not by the detail.**
- L listed two lifecycles (ItemRole: 7 states, 13 transitions; ItemCategory: 3 states, 8 transitions). All 21 transitions are `drivenBy` a workflow step, and both lifecycles became `tracked`: variables plus the steps that change the tracker, never a process of their own.
- H made the lifecycle a model, not a phase.
- P had no ItemRoles either.
- fz5's chart kept ItemRoles as a process that its own NeedsTriage state asks a person to drive. The judge flagged this.

**Happy path first** gives cheap and fast first drafts (7 calls: 81 s critical, $3.09, 16 leaves). But they fill only a third of the source items. The refinement then costs more than a full detail ($8.09, 262 s critical), because each Refine call rereads its phase, the plan, the work list and the guide. H is the slowest and costliest variant. Its value is a pass that sees all the phases at once (the Gaps call) and that leaves its findings as data.

**Path writing per phase (P).** One WritePaths call per phase ran in parallel, each running `check.sh` on its harness:
- 8 calls, 4926 s serial, **1045 s critical** (fz5 Paths: 2 calls, 1164 s), $8.63 (fz5: $4.04), **202 paths** (fz5: 83);
- **167 of 202 pass as delivered.** Prepare 20/20, Examine 17/17, Verify 14/14 and ShowList 19/20 were rechecked here; ApplyOutcome 33/33, ConfirmOverride 32/32 and Shape 28/28 are as the agents reported them; AgreeDirection passes only 4 of 38;
- **201 of 202 pass with two fixes,** which the agents found themselves:
  - Seed must leave an `in_*` that a path omits unset (AgreeDirection's other 34 paths hung in Seed: the engine gap of §1, met again);
  - one composite output needs `required: false` (ShowList's `find-bound`).
- Shape's paths pass only with a check that tolerates chart warnings: the stock `check.sh` stops on the three M2 warnings of the harness.

The local view encourages over-enumeration: every value of every input becomes a path. The phase prompt needs the cover rule of §1 (a minimum per phase) and a path budget.

## 3. Detailing phases in parallel

| stage | serial | parallel (critical) | speedup |
|---|---|---|---|
| P detail, 8 phases | 1183 s | 239 s | 4.9× |
| L detail, 9 phases | 1255 s | 205 s | 6.1× |
| H happy paths, 7 phases | 487 s | 81 s | 6.0× |
| H refine, 7 phases | 1351 s | 262 s | 5.2× |
| P paths, 8 phases | 4926 s | 1045 s | 4.7× |

The calls are bound by the API, not the CPU: 8 parallel calls ran on 4 CPUs with no slowdown, except when they ran `check.sh`. The critical path is the largest phase (ApplyOutcome or Shape, 30k output tokens), so splitting a large phase helps more than adding phases.

**What each phase agent needs:**
- the **plan**: the phase's purpose, outcome, exits with their meanings, and the transitions;
- the **data contract**: every variable it reads or hands up, with its schema, `producedBy` and `usedBy`;
- the **roles**, so that forms go to the right person;
- the plan's **seams**: who sets `targetState`, who posts the comment, who removes conflicting labels;
- its **source lines** and the model items on them.

What goes wrong without it:
- without the contract, two phases name one value differently (`targetRole` against `targetState`) or both write it;
- without the seams, they both do one step (the duplicated `ReadItem` and comment posting seen above);
- with the source slice alone, a phase models steps that belong to its neighbours (H's ConfirmMove in three phases).

**Seam detection** is code: `merge.mjs` reports duplicate keys, constant clashes, schema mismatches, missing, extra or unrouted exits, and inputs that are unplanned or unproduced. It found every structural seam. Semantic seams (two phases doing one step) need the Gaps pass or a judge.

**Redoing one phase alone works.** A phase that fails its harness or its paths is redone alone with its findings as `reason`; the others, the plan and the merge stand. A change of the contract (a new exit or variable) needs a new plan and a redo of the phases that read it. This is what H's Gaps and Refine do.

**Against one Chart call:**
- the critical path drops from 1182 s to 620 s, a 1.9× speedup, because three sequential Opus stages (ListStates, Events, Chart) become one short Plan call plus parallel Details;
- the cost rises by 37–42%, and the library is larger;
- on the 4-CPU machine the gain needs the Paths stage parallel too, since it is the larger stage.

**Formalize as a parent spawning children.** The engine already has everything this needs: `spawn` with `forEach`, `children.all` joins, `shared` results.

```
Formalize
  Model        Inventory, then Cast, Data and Outside in parallel   (sonnet)
  Plan         plan.json, candidates.json: phases, contracts, seams (opus)
  Detail       spawn DetailPhase forEach plan.phases                (opus, or sonnet for small phases)
  Join         children.all → Merge (code: merge.mjs) → seams?
               seams → Plan (round 2, with the seams as reason)
  Gaps         one call over the merged chart: plan2.json, work.json (opus)
  Refine       spawn RefinePhase forEach phase with work             (opus)
  Paths        spawn PathsPhase forEach phase, a budget per phase    (sonnet/opus)
  TopPaths     code: one path per distinct combination of phase exits, phase stand-ins
  Verify       check.sh: each phase harness, then the top
```

Each child reads `shared/plan.json` and writes `shared/phases/<key>/phase.json`. Redoing one child is redoing its row of the spawn.

## 4. Which model tier for each stage

The evidence comes from:
- fz5's metrics: which model each stage ran on;
- the same H happy-path calls (Apply, Survey) run on Sonnet 5.6 and Haiku 5.5;
- the Sonnet judge.

| stage (variant) | kind of work | today | evidence | could run on now | in the future |
|---|---|---|---|---|---|
| Intake, NumberLines | copy, number | haiku / code | fz5 | edge, low | code |
| Inventory, Cast, Data, Outside (fz5, P, L) | structured extraction | sonnet | fz5: 247 s, $1.60 | small–normal, low–medium | small, low, against a fixed schema |
| Hypothesis / Plan (H, P, L) | decompose the whole source | opus | 110–169 s, $0.47–0.82 | big, high | big, medium |
| ListStates + Events + Chart (fz5) | whole design | opus | 935 s, $5.47 | big, high | replaced by Plan plus Detail |
| Detail per phase (P, L) | design one slice | opus | 205–239 s, $0.6–1.3 | big, medium; normal for small phases (Verify, ShowList) | normal, medium |
| Happy path per phase (H) | design a linear slice | opus | Sonnet: valid in 48–50 s at $0.21, but thinner (Apply 1 leaf against Opus's 3). Haiku: valid, but 136–245 s, 11–32 turns, 31–58k output tokens of retries, $0.03–0.10 | normal, medium | small, medium, once the happy path is a structured extraction (steps and outcome from `hypothesis.json`) and code writes the chart |
| Merge, seam check, top-level paths, harness | mechanical | code | `merge.mjs`, `gen.mjs` | code | code |
| Gaps (H) | cross-phase reasoning | opus | 232 s, $1.22 | big, high | big, high: it is the only call that sees everything |
| Refine per phase (H) | edit one slice to a work list | opus | 145–262 s, $0.73–1.54 | normal–big, medium | normal, medium |
| WritePaths per phase | rows and answers that satisfy tables | opus | 113–1045 s; most of the time goes to `check.sh` loops | normal, medium | small, low, with code generating the skeletons from the cover (§1) and the model writing only the stand-in outputs |
| Verify / judge | compare and report | sonnet | judge: 84 s, $0.31 | normal, low | small, low, for the item checklist |

## Recommendation

**Adopt:**
- **Plan before detail.** One plan call with phases, a data contract and seams, in the workflows-and-lifecycles form (L): every lifecycle transition is driven by a named workflow step, or it is declared outside the run. This prevents s3's undriven ItemRoles.
- **Detail each phase in parallel,** each from the plan, its contract and its slice. Merge by code, with the seam check.
- **Paths per phase in parallel.** The paths need generated skeletons and a per-phase budget, plus top-level paths generated by code from the phase exits.

**Expected savings on s3:**
- design critical path 1182 → about 620 s, and paths 1164 → about 300 s with a budget;
- the run from about 3100 s to about 1500 s;
- cost: +40% for design, unless small phases move to Sonnet;
- a library about 1.5 times as large;
- reruns limited to one phase.

**Do not adopt:**
- **phases as a way to cut paths:** the count stays the same (s3: 75 against 75);
- **H's happy-path-first as the main route:** it is the costliest variant ($12.87, 685 s). Keep its Gaps pass as a cross-phase review after the merge, sending work lists to the phases.

**Changes needed:**
- **engine and CLI:** `start: { state, vars }` in path files, through `move` and `edit`; composite and child stand-ins (`stubs`) in the check's player; `check.sh --process` over shared fixtures;
- **skill:** the plan, detail, gaps and paths-per-phase prompts (`q2/prompts/`), `merge.mjs` and a contract check, and a tier and effort per stage in Formalize's chart, as in §4.
