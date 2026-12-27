# Prototypes P1–P4: results

The tests [PROTOTYPES.md](../PROTOTYPES.md) set for [REDESIGN.md](../REDESIGN.md). P5 and P6 (the supervisor) were not
part of this run. Agent calls cost **$12.08** in all, against a $25 limit: $4.63 for writers and experts, $7.45 for
four evaluations. Per-call costs are each call's own: a resumed or forked call reports its session's cumulative
total, so its own cost is that total less its base's.

| Test | Measure (decided up front) | Result | Verdict | Cost |
|---|---|---|---|---|
| **P1** completeness → questions | ≥ half of D4's model gaps named, ≤ 3 false findings a model | **21 of 30 gaps (70%)**, 12 useless or false items in 89 (at most 3 a model); 3 of the expert's 22 questions reproduced | **keep**, as the minimum of `Ask` and the input of `Fix`; the writer's own questions stay | $0 |
| **P2** path coverage | C2 losses explained by missing paths drop by ≥ two thirds; every new path passes or exposes a real chart fault | **0 of 22** named C2 losses covered; +37 kept paths, all passing; 17 new child paths fail, all generator faults; no chart fault found | **change**: the four extensions do not reach the losses; the work is a child-aware replay, shortened timers, the pin fix and content checks | $0 |
| **P3** one session fills the extended model | score ≥ D4 on s5 and s8 (22, 19); cost within 30% of D4 | **s5 23, s8 19**; $1.12 and $2.10, against D4's corrected $1.29 and $1.65 (−13%, +27%) | **keep** the extended schema, small and with defaults | $3.22 writers + $3.82 evaluations |
| **P4** fix loop with short findings | clean in ≤ 2 rounds; each round under half the first call's cost | **clean in 2 rounds on both**; rounds cost 40%, 42% (s5) and 45%, 17% (s8) of the first call; scores s5 23, s8 18 | **keep**, with two rounds as the bound and the writer running only `compile.ts --check` | $1.41 writers + $3.63 evaluations |

## P1: completeness → questions

`alternatives/D-compiler/compiler/completeness.ts <model.json>` lists the model's missing elements, one line each:
`ASK` (a question to the owner: the source leaves a route open) or `FIX` (the model claims something the chart cannot
hold), the rule, the model field, why. 24 deterministic rules, among them: a decision without a decline; a loop whose
exhausted end the source does not give; an outside system without a failure route; agent failures with nowhere to go;
a child failure that fails the run; an end output written on some routes and not others; an outcome that states a
route, not a fact; an event joining two facts or merging a deadline with a decline; a check that only counts; a
revisited agent step whose old evidence satisfies its outcome; a form reopened without showing why; a wait the source
times but the model does not; a cancel "at any point" that the waiting steps cannot take; tiers taken from the role;
a long process without phases; every departure; and, for the extended model, unreached entity states, imports no one
exports, and the steps reaching a system without routing its declared failure.

Scored by hand against a ledger of the D4 evaluators' model gaps (compiler, generator and harness faults left out):
[p1/SCORING.md](p1/SCORING.md).

| | s1 | s2 | s3 | s4 | s5 | s6 | s7 | s8 | all |
|---|---|---|---|---|---|---|---|---|---|
| model gaps | 3 | 4 | 3 | 3 | 1 | 5 | 5 | 6 | 30 |
| caught | 2 | 3 | 3 | 2 | 0 | 3 | 4 | 4 | **21** |
| useless or false | 0 | 1 | 2 | 0 | 3 | 1 | 3 | 2 | **12** |
| expert questions asked / reproduced | 2/0 | 2/1 | 4/0 | 2/0 | 1/1 | 1/0 | 7/0 | 3/1 | **22/3** |

The rules were written with these evaluations open, so 70% is an upper bound. The fresh P3/P4 models are a better
test, and there it held. On s8's first model it raised `cancel-anytime` and `wait-untimed` for the send day and the
week's end. Those were the two omissions behind the P3 evaluator's C3 = 1, and that evaluator quotes the checker's
lines. On s5 it raised `stale-evidence` on Draft, which the P3 evaluator found by probe ("an unchanged draft passes as
a revision").

What it cannot do: faults inside a CEL check ("blocked by any one migrate ticket"), prose (a brief with two starting
points), and the readings of the text that the expert was asked (who decides, whether a count includes the first
pass). The writer's questions stay primary for those.

## P2: path coverage

Added to D's generator (`routes.ts`, `artifacts.ts`, `simulate.ts`):

- each arm of a `||` and each side of a ternary in a `set`, with witnesses;
- each bounded loop taken twice, in the root and in children;
- a child decision on the child's own cells no longer held to the item's parameters, and the first item rewritten
  when none goes the child's way;
- form answers taken from the simulated list they must name;
- literal template lines as file checks.

Regenerated on the eight D4 models, with D4's options, and run with `check.sh`: [p2/SCORING.md](p2/SCORING.md).

- **Kept paths:** 136 → 173, all passing. The new ones: s3 +8, s6 +2 and s8 +25 arms; s2, s5 and s8 +1 loop taken
  twice.
- **Failing new paths:** s7's 17 Lane routes, which D4 refused to generate, now are, and all fail (expected
  `resolved`, got `waitingOnHuman`). This is a **generator fault**: the children's stand-in rows do not carry the
  decisions' examples into cells an outcome's `set` writes, and `simulate.ts` never replays a child. Two
  enum-breaking witnesses (s6, s8) were generator faults too, and are fixed. One more showed up on P4's s8 model
  (`check-request-incomplete-arm-5`, REFUSED) and is still open.
- **C2 losses covered:** 0 of 22. Where the losses are:
  - children not replayed (s4, s5, s7): 8 of the 22;
  - timers no path waits for (s2, s8);
  - routes dropped on a pinned example (s2, s3);
  - checks of headings where content matters (s3, s4, s5, s6).
- **Side effect:** the arms add repeats. The P4 s8 evaluator counted 52 paths with 31 distinct answer sets, and
  took the repeats as noise.

## P3: one session fills the extended model

Extended in `alternatives/D-compiler/` (`model.schema.json`, `compiler/model.ts`, `writer/GUIDE.md`, the
`examples/talk` model), every field optional with a default:

- `entities[]` with `states[]`, each a `fact`; `steps[].enters` (event → `entity.state`);
- `imports[]` and `exports[]` per process;
- `ends[].outputs`;
- `loops[].exhausted.src`;
- `roles[].failure` for outside systems.

The compiler checks the references and ignores the rest.

Run by `prototypes/p34/p34.sh`, isolated. The writer worked in a scratch folder with a copy of the D folder (without
D's RESULTS.md) and a copy of the source. It had nothing of `evals/`. The expert got the source and the questions.
P3's fix call is D's prompt-2, forked from call 1. The writer runs `check.sh` itself. Staged runs:
`evals/runs/P3/<s>/`.

| | s5 | s8 |
|---|---|---|
| fields filled (call 1) | 2 entities, 11 states, 11 `enters`, 7 imports, 3 exports, outputs on 2 of 3 ends, the loop's `exhausted.src` | 1 entity, 8 states, 17 `enters`, 0 imports, 4 exports, outputs on 3 of 4 ends, the loop's `exhausted.src` (no system role) |
| score (D4) | **23** (22): C5 2 | **19** (19): C2 2, C3 1, C4 2, C5 2 |
| cost (D4 recorded / corrected) | $1.12 ($2.05 / $1.29) | $2.10 ($2.59 / $1.65) |
| machine time (D4) | 188 s (240 s) | 679 s (623 s) |

The schema's size did not cost quality. But s8 lost C3 for the same two omissions as D4: no cancel at any point and
no timed waits. The new fields do not raise them by themselves; the checks that read the fields do (P4).

**D4's recorded costs are over-counted.** `metrics.mjs` adds the resumed fix call's cumulative total. s5 cost $1.29,
not $2.05; s8 cost $1.65, not $2.59. The $18 for all eight is about $11–12. This is the error B's driver made.

## P4: fix loop with short findings

The second fork of call 1 got the expert's answers and the driver's findings: `completeness.ts` plus the
`check.sh` lines that name a fault, one line each. The writer was told to change the model or record each line as a
departure or an assumption, and to run only `compile.ts --check`. The driver re-checked after each round, for at most
two rounds, with the tools unchanged. Lines per round (all / FIX / ASK / last check line):

| | first model | after round 1 | after round 2 | round costs (first call) | round times |
|---|---|---|---|---|---|
| s5 | 21 / 2 / 1 / findings | 10 / 0 / 2 / findings | 6 / 0 / 0 / **ok** | $0.30, $0.31 ($0.74) | 43 s, 35 s |
| s8 | 30 / 7 / 7 / findings | 22 / 3 / 2 / findings | 12 / 0 / 3 / **ok** | $0.58, $0.22 ($1.28) | 142 s, 44 s |

What is left after round 2 is departures and advisory lines (`NEEDED`, a `BRANCH` no path takes, a dropped
speculative path). These are generator gaps, not model faults.

- **Scores:** s5 23 (P3 23), s8 18 (P3 19). On s8, C3 rose from 1 to 2, because the waits became timers after
  `wait-untimed`. C6 fell by 1 for a Sunday date in the writer's own working-day arithmetic, and C8 by 1 for five
  validate runs. Both scenarios are within the ±3 noise.
- **Against P3's fix:** on s8, P4's two rounds took 186 s and $0.80, against P3's one fix call at 438 s and $0.73.
  In that call the writer read the compiler's source to debug a check.
- **`cancel-anytime` stayed open in both branches.** P4's writer recorded it as an assumption: an `ASK` is the
  owner's to answer, not the writer's. The model cannot express it yet, so the evaluators' first fix is a schema
  change (below).
- **The filter let advisory `NEEDED` lines through** (14 of s5's 21 first lines). They cost reading and changed
  nothing.

## What should change in REDESIGN.md

1. **Ask:** the completeness `ASK` items join the writer's questions in the `Ask` round: they go to the owner or the
   expert, never back to the writer. Rank them by steps affected and cap the round at ten (s7 gave 12, s8 8). The
   writer's own questions stay; code guarantees the structural minimum (P1).
2. **Fix:** at most **two** rounds, not three (both converged in two). Findings are one line each: kind, rule,
   model field, why. Advisory lines are left out: `NEEDED`, `unproved`, a dropped speculative path. The driver runs
   every check; the writer runs only `compile.ts --check`. It is faster and needs no reading of the compiler's code
   (P4).
3. **Paths (item 4 of "The checks", item 3 of "Work"):** before arms and loops twice, which stay but capped per step
   and with repeats removed by answer set, the generator needs:
   - the **children replayed** like the root: their tables, stand-in rows and shared files, simulated before
     `check.sh`;
   - **timers shortened** in a test copy, so a deadline path runs;
   - the **decider fix**: evaluate a branch, never compare a pinned value with its example;
   - **content checks**: what an outcome or an end claims, with a stand-in that breaks a check to prove it.

   The measure "C2 losses drop by two thirds" stays open until then (P2).
4. **The model:** keep the extended fields: one session filled them at no loss (P3). Two shapes are missing, and the
   evaluators of D4, P3 and P4 ask for both on s8:
   - a **`wait` step kind** (a timer with no one to answer);
   - a process-level **cancel at any point** (`cancelAnytime: { role, event, until }`), compiled as a withdraw form
     beside every waiting leaf.

   Without them the writer can only record a departure, and C3 is capped.
5. **Checks:** add `completeness.ts` as check 3 as built. Keep in mind that it cannot see faults inside a CEL check
   or in prose. The trial and the evaluators' probes stay the only check of those.
6. **Targets:** the cost target "at most $18 for all eight (D4's)" rests on over-counted costs. D4's real figure is
   about $11–12, and the redesign's target should say which.
7. **Cost per call:** the adapter's resume mode must report a call's own cost. A fork (`--fork-session`) reports the
   cumulative total too: the measured P3/P4 forks included call 1's cost.
