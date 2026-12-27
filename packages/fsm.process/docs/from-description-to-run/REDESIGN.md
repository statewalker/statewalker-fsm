# Formalizer v3: one modelling session, a compiler, code checks

The redesign that [ANALYSIS.md](ANALYSIS.md) leads to. It keeps what measured best in each alternative:

- **from D:** the model and the compiler;
- **from A:** the static checks and the path generator;
- **from B:** the outer HFSM and the trial;
- **from C:** resuming one session.

It drops Formalize v1's analysis stages (cast, states, code, plan, detail, paths). The human accepted the
principle and the targets below on 2026-12-27
([statewalker-root#1105](https://github.com/statewalker/statewalker-root/issues/1105)). [PROTOTYPES.md](PROTOTYPES.md) tests its hypotheses cheaply before the full version is built.

## The principle

**The LLM interprets; the formalizer computes.** An LLM step is kept only where the work is interpretation: reading
the text, choosing what is a person, a role, an entity, a decision or an outcome, and asking the owner. Everything
that follows from the model is code: the library, the checks, the paths, the questions about missing elements, the
diagrams. The methodology's fixed criteria are fields of the model, checked by code, not stages run by agents.

## The process

One HFSM, `Formalize3`, with five LLM calls at most on a typical source:

```
Read ──► Model ──► Compile ──► Check ──► Fix ─┐
          ▲   (LLM)    (code)     (code)  (LLM) │
          └──── Ask (owner or expert) ◄───────┘
Check passes ──► Trial (real agent, one path) ──► Report (code, plus one LLM summary)
```

| State | Who | Does | Ends |
|---|---|---|---|
| `Read` | code | copies the source into the run folder; loads the schema, the guide and one worked example | `ready` |
| `Model` | LLM (big, high) | writes `model.json` in one session that sees the whole source; lists its questions | `modelled`, `questions` |
| `Ask` | person or expert | answers the questions; the answers go back into the same session | `answered`, `cancelled` |
| `Compile` | code | D's compiler: the whole library from the model, byte-identical for the same model | `compiled`, `refused` (model problems) |
| `Check` | code | the checks below; each finding names the model field it belongs to | `clean`, `findings`, `questions` |
| `Fix` | LLM (the `Model` session, resumed, same tools) | changes the model for each finding, or records it in `departures` with a reason | `modelled` |
| `Trial` | code driving one real agent | runs the one path that crosses the most agent states | `passed`, `failed` (back to `Fix` once) |
| `Report` | code | RESULT.md, MAPPING.md, metrics; one short LLM summary of the contested findings | `formalized`, `unverified` |

Bounds:

- `Fix` runs at most two rounds (P4: both scenarios were clean in two, each round costing 17–45% of the first
  call); advisory lines are filtered out of the findings it gets.
- `Ask` runs at most two rounds.
- `Trial` sends back once.
- Running out of rounds ends `unverified`, listing what is open: never `formalized` on an unproved library.

Large sources (more than one process boundary in the text, or more than about 40 steps) split by **process
boundary only**. `Model` writes the top-level model with each sub-process as a contract (parameters, outputs, ends,
cells it imports and exports). Then one `Model` session per sub-process runs in parallel. `Check` always runs on the
merged library.

## The model: where the methodology lives

D's `model.schema.json`, extended. Every item keeps `src`, the source words it comes from. The criteria of analysis
become required fields:

| Criterion | Field | Checked by code |
|---|---|---|
| actors | `roles[]`: person, agent (`tier`, `effort` from the engine's lists), outside system (with its fake) | every step names a role; every agent step has a tier; every outside system has a fake |
| entities and their lifecycles | `entities[]` with `states[]` named as observable facts | every entity state is reached by some step; every step that changes an entity names the state it leaves |
| events | per step: `outcomes[]`, each an observable fact with its condition | every outcome has a target; for agent steps, only the outcomes the agent may claim; data decisions are table rules |
| order | `phases[]`, `steps[]`, `loops[]` with bounds and the end their last failure takes | every loop is bounded and names its exhausted end |
| outcomes | `ends[]` with the outputs each writes | every end is reachable; every declared output is written on every route into the end |
| data | `cells[]` with schema, the steps that read and write each | read before write; unguarded optional reads; cells declared at the common parent (data scopes); conflicting writers between sub-processes |
| interactions | `imports`/`exports` per process | every import has an exporter; this gives the sequence diagram |

## The checks

All are code, run in `Check`, and each names the field it belongs to:

1. **Schema and semantics:** the compiler's `--check`, the engine's `validate --strict`, data scopes. A value is
   refused where it is written (an invalid tier never leaves `Model`).
2. **Static proofs, no run:**
   - reachability of every state and end;
   - determinism of every table (one event per case, no overlap);
   - every event a state needs can be produced;
   - every output an end declares is written on every route into it.
3. **Completeness → questions:** each missing element becomes a generated question to the owner, with the source
   words it concerns. An element is missing when it has a role without a decision, a decision without a decline,
   a loop without an exhausted end, or an outside system without a failure. The LLM adds its own questions; code
   guarantees the minimum.
4. **Generated paths, replayed through the engine's table evaluator without a run (D's `simulate.ts`):**
   - each end;
   - each arm of each rule's condition, each `or` of a `when`;
   - each loop taken twice with the same answer;
   - each spawned child's branches and loops;
   - forms needing ids known only at run time, answered from the simulated ids.

   Paths check the outputs an end writes, not only the route.
5. **Fixtures:** each outside system's fake is built (`fixtures/setup.sh`), and the trial path uses it.

Findings go back to `Fix` short and precise, one line each: what, where (the model field), and why. The validator's
long messages are cut to that
([statewalker-fsm#527](https://github.com/statewalker/statewalker-fsm/issues/527)).

## Models and effort

| State | Tier | Why |
|---|---|---|
| `Model`, `Fix` | big, high | interpretation of the whole text; the one place quality is decided |
| `Ask` (expert stand-in in evaluations) | normal, medium | answers from the source alone |
| `Trial` | the tiers the library declares | it tests them |
| `Report` summary | small, low | rewording of findings code already made |

There is no small model in a judging step: code replaces every mechanical step instead.

## Targets

Measured on the same eight scenarios, fresh evaluators, with every run isolated outside the checkout:

- **Score:** at least 175 of 192, as the mean of two full runs, with reruns within 2 points per scenario.
- **Cost:** at most $12 for all eight (D4's corrected cost: its recorded $18 counted resumed calls' cumulative
  totals). The real-agent trial's cost is not in it: it is reported separately.
- **Time:** at most 45 minutes of machine time for all eight, also without the trial.
- **Calls:** at most five LLM calls a run on s1–s6.

## Work, in order

> **Prototype changes (P1–P4, `prototypes/RESULTS.md` on `claude/fsm-eval-proto-a`):** the completeness check
> (24 rules, 70% of D4's gaps) feeds `Ask`, and its questions go to the owner or expert, never back to the
> writer; the extended schema costs nothing in quality (P3: s5 23, s8 19 against D4's 22, 19); the schema gains a
> `wait` step kind and a process-level cancel-anytime; path generation must replay children, shorten timers and
> check content (P2's new arms and loops covered none of the 22 named C2 losses), with repeated paths removed.

1. **Model schema v3:** extend D's schema with the fields above. The compiler refuses a model missing them. Port
   D's compiler into the package: `packages/fsm.process/docs/from-description-to-run/formalize3/`, or a package of
   its own once stable.
2. **Checks:** wire the skill's static checks, data scopes and the completeness → questions generator onto the
   model. One finding format.
3. **Path generator:** the coverage above (arms, loops twice, child loops, runtime ids, output checks) in the
   compiler's replay.
4. **The HFSM `Formalize3`** with the states above, the resumed session, and the trial. The engine resumes a CLI
   session only through a host-side agent command (B's `b-agent.mjs`); give the engine's adapter a resume mode,
   with per-call costs (a resumed session reports cumulative totals).
5. **Evaluation:** run all eight scenarios twice, isolated. Compare with the skill (180), A4 (177), B3 (174) and D4
   (167). Then the new domains: legal procedures, company creation, house building.

## The supervisor

> **Prototype verdict (P5, P6):** the multi-session supervisor is dropped from the formalizer. On s8 and s7 it
> scored 17 and 14 against D4's 19 and 17, at 10–49% more cost. Its parts kept their contracts exactly; the faults
> sat in what a contract does not say (value formats, the engine's failure ends, cross-cutting cancels, conventions
> written as prose). Large sources stay with one `Model` session. What stays: the contract check in code,
> escalation as a routed event, and the rule below that a shared decision has one owner recorded in a cell. In
> generated processes the boundary rules go into the compiler, and no LLM supervisor is added by default. The
> replay test (P6) passed after four fixes, kept as rules: parallel calls keyed by id, paths relative to a run
> root, time masked in stored files, the code version in every event. Details:
> `prototypes/supervisor-RESULTS.md` on `claude/fsm-eval-proto-b`.

The formalizer's failures were failures of ownership. A value written by one stage, wrong, and only seen by another
that could not change it: v1.3 s3's tier, which three children saw and none could send back. F1's faults appeared
where separately designed parts were joined. The fix is one owner of every decision that spans parts: a
**supervisor**.

**In the formalizer**, the `Model` session is the supervisor:

- **It holds the global context:** the whole source, the model, the contracts between sub-processes, and the
  owner's answers.
- **It alone decides** anything that crosses a boundary: roles, shared cells, contracts, ends.
- **Sub-process sessions model only their part.** When their part needs something the contract doesn't give, they
  end `escalated` with the question. The supervisor answers it, from its context or by asking the owner. It changes
  the contract if it must, and re-spawns only the parts the change touches.
- **Escalation is an event with a route,** never a retry.

**In the business processes the formalizer generates**, the same pattern applies where the source has interacting
parts:

- **The supervisor is the state at the common parent** that owns the shared cells. The data-scope rule already
  places those cells there.
- **It spawns the children** (sections of a report, the reviews of a change, the steps of onboarding), receives their
  escalations and makes the decisions they share: a person's form, or an agent with the global context.
- **The formalizer adds a supervisor only when** at least two spawned children share cells, or a child's question can
  change the parent's contract. A linear process doesn't need one and shouldn't pay for it.

**What keeps the FSM guarantee:** the supervisor's decisions are recorded as events and written into cells, never
held only in an agent's conversation. A run then replays from its events to the same state, whatever the
supervisor's agent remembered.

**What the engine needs:**

- **A child end carrying a question:** an `escalated` end whose output is the question.
- **The parent re-spawning a child with new parameters:** this exists (keys per visit, `skipIf`).
- **A resumable agent session per supervisor instance,** with per-call cost (the adapter's resume mode, below).

**The rules the formalizer learnt about itself, applied to every process it generates:** the formalizer is itself a
business process, and these rules come from its failures:

1. **Every check has a route back to the state that owns the value it checks.**
2. **Every bounded loop names the end its last failure takes.**
3. **A value is validated where it is written, not where it is read.**
4. **Every end's outputs are written on every route into it.**
5. **Every outside system has a fake for the tests and a failure outcome in the chart.**
6. **Small models only do mechanical steps.** Judgement goes to an agent with the context it needs, or to a person.
7. **A decision that several parts share has one owner,** the supervisor, and is recorded in a cell.

Before any of this is built, [PROTOTYPES.md](PROTOTYPES.md) tests it (P5, P6).

## What changes for the skill

The skill `fsm-process-from-description` stays the free-form baseline and the reference the `Model` session reads.
Its checks (`check.sh`, `static.mjs`, `smoke.mjs`) move behind the model, so the skill and the formalizer share
one checker.

## Risks

- **A schema too rich to fill in one session:** keep each criterion's field small, with defaults, and show one
  worked example.
- **The compiler's chart shape caps quality.** D lost most on the two largest sources. The split by process boundary,
  and the model's `departures` for hand-written parts, are the escape hatches; measure them on s7 and s8 first.
- **Generated questions may flood the owner:** rank them by the number of steps each affects, and ask at most ten
  per round.
