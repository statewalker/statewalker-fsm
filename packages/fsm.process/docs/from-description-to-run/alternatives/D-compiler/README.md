# Alternative D: a compiler

ANALYSIS.md §4 D. The LLM writes **one compact intermediate model, once**. Deterministic code (a compiler) generates the whole `@statewalker/fsm.process` library from it. Terms:
- **model**: `model.json`, the intermediate model, valid against `model.schema.json`.
- **writer**: the one agent session that writes the model (two calls: write it, then fix it against the checks).
- **expert**: a fresh-context agent answering the writer's questions from the source alone (`evals/harness/expert-prompt.md`).
- **layers**: the skill's deterministic checks: layer 1, routes; layer 2, rules (`check.sh --routes`, `--cases`).
- **generated paths**: test paths the compiler derives from covering routes. No agent writes a path.

## What is here

| file | what it is |
| --- | --- |
| `model.schema.json` | the intermediate model: roles (person, agent with tier and effort, outside system with its fake), processes with parameters, cells (data with a schema), phases, steps, ends, loops with bounds, and `src` (the source words) on every item |
| `compiler/compile.ts` | the CLI: `--check <model>` (schema and semantics), `<model> <work>` (compile), `--report <model> <work>` (RESULT.md) |
| `compiler/model.ts` | types, each step's events and targets (the graph), the semantic checks |
| `compiler/chart.ts` | `process.json` and `process.fsm.json`: composites from the phases (dissolved where they share no data), transitions routed through them, CEL event tables per step kind, re-ask, rounds and loop counters, cells declared at the nearest common parent of their users, `creates`, required inputs from the data check |
| `compiler/routes.ts` | the data check (cells written on every route into a step), samples from schemas, the covering-route search (loop bounds, rounds, decisions that keep their answer while their data is unchanged) |
| `compiler/artifacts.ts` | prompts from the briefs, stand-in rows from the output schemas, the generated paths (answers from the form schemas, decision examples carried back to the writer of each cell, children answered along the route their own parameters select, at every depth), fixtures (a generic fake CLI per outside system, with flags and one-shot answers for state; `setup.sh` for git repositories with commits and branches) |
| `compiler/simulate.ts` | each generated path replayed through the engine's own `compileTable`/`evaluateTable` with no run: a path whose hop would send another event is dropped as not realizable; the kept ones get exact `vars`, `forms`, `files`, `children` checks; a form message, write or spawn whose expression fails is a finding; the rules layer's hand cases come from the replayed agent hops |
| `compiler/docs.ts` | `MAPPING.md` (stages, routes, Cast, Goals: in the skill's lint format) |
| `compiler/schema-check.ts` | a small JSON Schema validator |
| `writer/GUIDE.md`, `writer/prompt-1.md`, `writer/prompt-2.md` | everything the writer is told |
| `examples/talk/` | a worked example (not a scenario): source and model, shown to the writer |
| `check.sh` | compile, `cli validate --strict`, `cli scopes`, `cli sequence`, the skill's `check.sh` (validate, build, layers 1 and 2, the generated paths with stand-ins: the one smoke run), RESULT.md |
| `run.sh` | one scenario end to end: writer call 1, expert, writer call 2 (resumed), the driver's final check, metrics, staging into `evals/runs/<tag>/<scenario>/` |
| `eval.sh` | a fresh evaluator (`claude -p` with Bash) on a staged run, from `evals/evaluator-prompt.md` plus a note on what made the folder |
| `batch.sh` | `run.sh` then `eval.sh` per scenario, two at a time |
| `metrics.mjs` | `logs/metrics.json` and `LOG.md` of a run |

## How to run it

```sh
D=packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler
node $D/compiler/compile.ts --check model.json            # the model's problems, or "model: ok"
$D/check.sh model.json <work>                             # compile into <work> and verify; RESULT.md
$D/run.sh D1 s1-purchase-request                          # the whole pipeline on a scenario (claude CLI needed)
$D/eval.sh D1 s1-purchase-request                         # score it
$D/batch.sh D1 s1-purchase-request s2-incident-runbook    # both, two scenarios at a time
```

`run.sh` keeps its work folder in `$SCRATCH/druns/<tag>/<scenario>/` and stages the result in `evals/runs/<tag>/<scenario>/`: the library, `model.json`, `MAPPING.md`, `RESULT.md`, `LOG.md`, `logs/metrics.json`, and `logs/d/` (stage times, the writer's operations, the expert's questions and answers, a transcript per call). Env: `WRITER_MODEL` (default `opus`), `EXPERT_MODEL` (`sonnet`), `T1`/`T2` (the writer's two time limits).

## Determinism

The compiler reads only the model (and the skill's fixed stand-in player, copied verbatim), iterates in model order, and stamps nothing: the same model gives byte-identical files. Check it with `node compiler/compile.ts model.json a; node compiler/compile.ts model.json b; diff -r a b`.

## What the checks decide

- **Hard:** the model's schema and semantics (`compile.ts --check`: a target that does not exist, a cell nobody declares, a form nobody can decline, an event leaving a phase for two places): nothing is compiled until they pass. `cli validate --strict`, files that do not parse.
- **Advisory:** the data check (`DATA`: a read some route reaches unwritten), dissolved phases (`PHASE`), the replay's findings (`MESSAGE`, `WRITE`, `SPAWN`, `EXAMPLE`: a stand-in failing its own check), a failing `fixtures/setup.sh` (`FIXTURE`), the layers' and the generated paths' findings. The writer fixes the model or records the finding in `departures` with a reason; contested findings reach RESULT.md. A layer finding does not stop the paths: they run all the same, so both are seen.
- **Speculative paths:** a path whose child takes a route of its own, stops short (`missing`) or fails (`childFailed`) is kept only when it passes, since the replay does not follow children; the dropped ones and their failure lines are in `logs/speculative.txt` and RESULT.md.
- The writer never edits the library: the driver recompiles it from the final model.
