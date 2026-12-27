# Free-form skill or fixed methodology: findings of the formalization evaluations

The question: how to make the formalization of a written process (a procedure, a runbook, an agent skill) into a
`@statewalker/fsm.process` library more deterministic, faster and cheaper by moving intelligence from the LLM into
the formalizer. This note gives the measurements, why the fixed-stage formalizer lost, where moving intelligence
into code did work, and the lessons about the evaluation itself. The redesign it leads to is
[REDESIGN.md](REDESIGN.md).

## The approaches and their scores

Every approach ran on the same eight scenarios (`evals/scenarios/`: s1 purchase request, s2 incident runbook, s3
triage skill, s4 code-review skill, s5 report generation, s6 plan-to-tickets skill, s7 follow-up skill, s8
onboarding). A fresh evaluator agent scored each run on C1–C8 ([criteria.md](evals/criteria.md)), 3 points each, 24
per scenario, 192 in all. The noise measured on repeated runs is about ±3 on a scenario and ±6 on a total.

| Approach | Where the intelligence sits | Best total (of 192) | Cost, 8 scenarios | Machine time |
|---|---|---|---|---|
| Skill (i16, i17) | one LLM session following the skill `fsm-process-from-description` | 180, 180 | – | – |
| A4 | the skill, plus code checks (static checker, path generator) | 177 | $41 | 141 min |
| B3 | one skill session inside a short HFSM: design, review, trial, report | 174 | $43 | 220 min |
| D4 | the LLM writes one structured model; code compiles the library | 167 | **$18** recorded, about $11–12 real (3 calls a run) | 43 min |
| C3 | an HFSM of three resumed role sessions: Analyst, Designer, Reviewer | 166 (C1: 156) | $38 | 152 min |
| F2 | fractal contract-first refinement, as a skill | 157 of 168 (s1–s7) | $82 | – |
| F1 | fractal contract-first refinement, as an HFSM | 120 of 168 (s1–s7) | – | – |
| Formalize v1.2 | the fixed-stage formalizer HFSM (cast, states, code, plan, detail, paths, verify) | 116 | – | – |
| Formalize v1.3 | v1.2 with its fixes; four scenarios run | s1 23, s3 1, s4 20, s5 20 | – | – |

Each alternative's design, iterations and failures are on its branch, `claude/fsm-eval-alt-<a|b|c|d|f1|f2>`, under
`alternatives/<name>/RESULTS.md`. Fairness: [KEY-AUDIT.md](evals/KEY-AUDIT.md) and
[FIXTURE-AUDIT.md](evals/FIXTURE-AUDIT.md).

## What the measurements say

1. **Splitting the analysis into a fixed order of LLM stages made the result worse, slower and less stable.**
   Formalize v1.2 lost 64 points to the skill. v1.3 scored 23 on s1 and 1 on s3.
2. **Adding code around one LLM design kept the quality and made it repeatable.** A and B are within noise of the
   skill, and B's reruns differ by 0–1 point per scenario.
3. **Letting code build the library from an LLM-written model halved the cost.** D used three agent calls a run, and
   lost about 13 points, mostly on the two largest sources (s7 17, s8 19).
4. **The more separate LLM stages an approach had, the more it lost at the seams:** C at 156–166, F1 at 111–120,
   Formalize at 116.

## Why the fixed methodology fails now

### It splits by aspect of analysis

Entities, roles, states, events and data depend on each other. A stage that fixes the roles commits before a later
stage finds the decision that changes them. Each stage decides with less of the text in view than one session has,
so quality drops, and the later stage can only work around the earlier one.

### Errors surface far from where they were made

A value written by one stage and checked by another is a seam, and a seam without a route back is a failure:

- **v1.3 s3 (1/24):** Plan wrote the root agent's tier as `"standard"`, which is no tier. Each of the three Detail
  children copied it into its test wrapper and failed validation. Each said "BLOCKED on the plan, not on this
  phase", and each retried three times, because a failed phase had no route back to Plan. The run ended with
  nothing to run; the nine wasted calls cost $4.89 of $8.59.
- **v1.2:** an advisory data-scope finding (D5) blocked the checker's paths, and the exports had no paths or
  stand-ins (C2 = 0 in all eight runs).

### Every stage call re-reads everything

An LLM call's cost is mostly reading: the source, the reference, the repository. Ten stages pay that ten times, and
each starts with a cold cache:

- **Formalize v1 on s3:** 294 file reads and commands, 17 reworks, ending `checkFailed` after 28 min and $14.49.
- **C on the same source:** 46–61 reads and commands, ending `formalized` in 20–21 min for $5–6.
- **Resuming one session pays:** C's Designer fix round took 3.7 reads and 125 s, against 24.5 reads and 614 s for
  its first call. A resumed B design turn cost $0.37–1.83, against $1.13–7.27 for a first turn.

### Fixing the order does not fix the decisions

The variance comes from the LLM's judgement: what is a role, what is an event, which decision is a person's. The
order of steps doesn't change that. What made results stable was elsewhere: a fixed output format, deterministic
checks, generated paths.

### The stages moved procedure, not intelligence

The stage prompts encoded *how to proceed*. Every stage was still an LLM making the same judgements, now in smaller
and blinder pieces. Nothing that was decided moved into the formalizer.

### Small models fail on judgement

A small-tier agent submitted valid outputs and then an empty call, which replaced them (the adapter bug, fixed in
`da7a6f0a`). A spec search judged on a small model lost a point in v1.3 s4. Small models fit only mechanical steps,
and code does those exactly.

## Where moving intelligence into code worked

Each of these is a function of the model: decidable, exact, repeatable and free.

- **CEL event tables:** 122 of 126 events decided in the chart; trigger code down from 1,097 lines to 4
  ([formalize/TABLES.md](formalize/TABLES.md)).
- **Static checks:** validation, data scopes (`docs/data-scopes.md`), reachability, read before write, unguarded
  optional reads, determinism of each table (the skill's `check.sh --static`).
- **Path generation:** B's path coverage (C2) rose from 1 of 24 points summed over eight scenarios (B1) to 21–22
  (B2, B3) once code generated the paths.
- **D's compiler:** one small declarative model, every library file written by code.
- **A real-agent trial after the checks:** B's real-agent runs (C9) went from 4 of 6 to 7 of 7.

The evaluators' remaining losses point the same way: they are coverage the code didn't generate (a loop taken
twice, each arm of a rule's condition, a spawned child's loops) and fakes nobody built. These are code gaps, not LLM
gaps.

## The equilibrium

**Split by decidability, not by aspect.**

- **The LLM interprets, in one session with the whole text in view:** what the text means; which parts are people,
  roles, entities, decisions and outcomes; what to ask the owner.
- **The formalizer computes everything that follows from the model:** compiling, validation, data scopes,
  reachability and determinism proofs, path generation, sequence diagrams, and the completeness check that turns a
  missing element into a question.
- **The methodology lives in the model's schema, not in a sequence of agents.** The fixed criteria of analysis
  (entities, roles, states as observable facts, events, outcomes, data read and written) are required fields that
  code checks.
- **The HFSM fixes only the outer order:** understand, model, compile and check, fix, trial, report. That is 3–5
  LLM calls.
- **Large sources split by process boundary only.** Each sub-process gets a full-design session, with contracts
  between them, and code checks the merged library. F1 showed that contracts isolate the drafting, not the
  integration.

## Lessons about the evaluation itself

- **Isolate every run outside the checkout.** The answer keys (`expectations.md`), earlier runs and a solved s1
  fixture in the skill folder were all in reach. No approach opened an answer key. Two s1 scores read the fixture
  and don't count (Formalize v2 22, B3v 24). Several runs saw earlier designs in search output (C3's s2, s4 and s8
  may be flattered). The fixture moved to `evals/skill-tests/`, and the harness now passes a copy of the source.
- **Measure cost per call.** A resumed `claude -p` session reports its cost and per-model tokens cumulatively; only
  the top-level `usage` is the call's own. B's driver over-counted: B1 cost $34.12, not $57.77. The engine never
  resumes a session, so its costs were right.
- **Treat ±6 on a total as noise.** Several "improvements" were within it; compare per scenario, with reruns.
- **Long chains must survive container restarts.** Two restarts killed v1.3's second half.
- **Messages to spawned sessions can arrive hours late.** C and D ran on older shared scripts for that reason.
  Give a session everything it needs at start, pinned to a commit.
- **The validator's output is part of the context cost.** Its volume should be cut to what an agent needs to fix the
  chart ([statewalker-root#527](https://github.com/statewalker/statewalker-root/issues/527)).
