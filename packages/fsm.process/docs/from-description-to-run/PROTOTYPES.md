# Prototypes before Formalizer v3

Quick, cheap tests of the hypotheses [REDESIGN.md](REDESIGN.md) rests on, run before the full version is built.
Each test has a measure decided up front and a verdict that keeps, changes or drops a part of the design.

**Budget:** about $35 of agent calls and 3 hours in all. Three of the tests need no agent call.

**Material already there:** alternative D's eight D4 runs on `claude/fsm-eval-alt-d`. Each has a `model.json`, the
compiled library, `evaluation.md`/`.json` and the expert's questions and answers. D's compiler is in
`alternatives/D-compiler/`.

## The hypotheses

| # | Hypothesis | Test | Agent cost | Kept if |
|---|---|---|---|---|
| P1 | Code can find a model's missing elements and turn them into the owner's questions | `completeness.mjs` over the eight D4 models | $0 | it names at least half of the gaps D4's evaluators found, with at most 3 false findings per model |
| P2 | Generated paths can cover what the evaluators found uncovered | extend D's replay with rule arms, loops taken twice, children's loops and runtime ids; regenerate on the D4 models | $0 | C2 losses explained by missing paths drop by at least two thirds; every new path passes or exposes a real chart fault |
| P3 | One session can fill the extended model (entities and states, imports and exports, loops' exhausted ends) without losing quality | D's writer with the extended schema, one call plus one fix, on s5 and s8 | about $8 | score ≥ D4's on both (22, 19), cost within 30% of D4's |
| P4 | Short code findings fed to the resumed session converge | P3's models through P1, P2 and the static checks, at most two resumed fix rounds | about $4 | clean in ≤ 2 rounds; each round under half the first call's cost |
| P5 | For a large source, a supervisor with per-sub-process sessions beats one session | s8 (and s7 if time allows): a supervisor writes the top model and the contracts, sub-sessions model their parts in parallel and escalate, code merges and checks | about $15 | score above P3's single session on s8, or equal at lower wall time; no integration fault left after the merged check |
| P6 | The FSM guarantee holds with a supervisor | replay P5's run from its recorded events, with no agent | $0 | identical states, cells and files |

Scoring uses the usual fresh evaluator (`evals/evaluator-prompt.md`). An evaluation costs about $2–3, and only P3,
P4 and P5 need one.

P1 and P2 may read `expectations.md` and the evaluations. They analyse finished runs offline, so nothing is
formalized from that knowledge. P3–P5 run isolated, with no access to `evals/`.

## The decisions they inform

- **P1:** whether the completeness check drives `Ask`, or the LLM's own questions stay primary.
- **P2:** whether paths need any LLM step at all.
- **P3:** how rich the v3 schema can be.
- **P4:** the `Fix` loop's bound and finding format.
- **P5 and P6:** whether the supervisor pattern goes into v3, and into the processes it generates.

## Report

`prototypes/RESULTS.md`: one row per test with the measure, the verdict and the cost, then what changes in
REDESIGN.md.

## Results

| # | Result | Verdict |
|---|---|---|
| P1 | 21 of 30 D4 model gaps (70%), at most 3 false or useless questions per model | keep: the minimum for `Ask` and the input to `Fix` |
| P2 | 37 new paths, all passing, covered 0 of the 22 named C2 losses | change: replay children, shorten timers, check content, drop repeats |
| P3 | s5 23, s8 19 (D4 22, 19), cost about D4's | keep the extended schema |
| P4 | clean in 2 resumed rounds on both, each round 17–45% of the first call; s5 23, s8 18 | keep, bounded at 2 |
| P5 | s8 17, s7 14 (D4 19, 17), 10–49% more cost, boundary faults past a passing check | drop the multi-session supervisor |
| P6 | identical events, cells, files and path traces on replay, after four fixes | keep, with the four fixes as rules |

Cost: $27.90 of agent calls (P1–P4 $12.08, P5–P6 $15.82), evaluations included. Reports:
`prototypes/RESULTS.md` (`claude/fsm-eval-proto-a`, 232a33ee) and `prototypes/supervisor-RESULTS.md`
(`claude/fsm-eval-proto-b`, f9b7d928).
