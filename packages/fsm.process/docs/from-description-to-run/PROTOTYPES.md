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
