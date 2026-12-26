# Results: alternative D, a compiler

Terms:
- **D:** this alternative. The LLM writes one compact intermediate model, and code compiles the library from it.
- **Model:** `model.json`, the intermediate model (`model.schema.json`).
- **Writer:** the one agent session that writes the model: two calls of one resumed session.
- **Expert:** the fresh-context agent that answers the writer's owner questions.
- **Skill:** one agent session following the skill's instructions (iterations i16, i17).
- **Formalize v1:** the HFSM formalizer, Formalize's final tables-only version.
- **Score:** the evaluator's total over C1–C8 (rubric criteria), out of 24.
- **C9:** a run with a real agent.
- **Machine time:** wall time less the expert's wait (`logs/metrics.json`).
- **Reworks:** the writer's `check.sh` runs after the first: each is a model fix after a check.
- **Departure:** what the source asks that the model cannot express.

Tags D1–D4 are the four iterations, one compiler change set each, all 8 scenarios. D4r is the second run of s1, s3 and s5 on D4's compiler, to see variance. Every run is in `evals/runs/<tag>/<scenario>/`, with `evaluation.md`/`.json`, `evaluation-reply.md`, `LOG.md`, `logs/metrics.json` and `logs/d/` (stage logs, transcripts, the expert's questions and answers).

The machine has 4 CPUs. At most 2 runs went at once, each followed by its evaluator. Evaluators were `claude -p` agents with Bash, given `evals/evaluator-prompt.md` plus a note on what made the folder (`eval.sh`). They reran `check.sh` themselves on fresh copies.

## The final iteration (D4) against the baselines

| scenario | D4 score | C9 | machine time | cost | agent calls | reworks | skill i16 | skill i17 | Formalize v1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s1, purchase request | 23 | n/a | 1.4 min | $0.91 | 3 | 1 | 23 | 23 | 22 (7.2 min, $2.35) |
| s2, incident runbook | 22 | pass | 2.3 min | $1.26 | 3 | 1 | 24 | 23 | 15 (30 min, $7.49) |
| s3, triage skill | 22 | pass | 6.3 min | $2.67 | 3 | 3 | 21 | 22 | – |
| s4, code-review skill | 22 | pass | 4.0 min | $1.88 | 3 | 3 | 23 | 22 | – |
| s5, report generation | 22 | pass | 4.0 min | $2.05 | 3 | 2 | 23 | 24 | – |
| s6, plan-to-tickets skill | 20 | pass | 3.2 min | $1.85 | 3 | 1 | 22 | 23 | – |
| s7, follow-up skill | 17 | fail | 11.2 min | $4.66 | 3 | 4 | 24 | 21 | – |
| s8, onboarding | 19 | n/a | 10.4 min | $2.59 | 3 | 2 | 20 | 22 | – |
| **total** | **167/192** | 5 of 6 pass | **42.7 min** | **$17.87** | 24 | 17 | 180 | 180 | |

Agent calls are always 3: the writer's two calls and the expert's one. The driver's final compile and check use no agent. Costs are the writer's and the expert's, from each call's stream-json result line. The evaluators' costs are not included: about $1.2–2.2 per run.

For comparison: the skill's sessions took 3.7–46 min per scenario, with no cost measured. Formalize v1 took 7.2 min and $2.35 on s1, and 30 min and $7.49 on s2. D's slowest run is 11.2 min. Its median machine time is 4 min, at about $2.

### The iterations

| tag | total | s1 | s2 | s3 | s4 | s5 | s6 | s7 | s8 | C9 pass | machine | cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D1 | 143 | 23 | 16 | 16 | 22 | 21 | 18 | 11 | 16 | 1 of 6 | 59.2 min | $20.91 |
| D2 | 163 | 24 | 21 | 20 | 23 | 23 | 20 | 17 | 15 | 1 of 6 | 49.1 min | $18.37 |
| D3 | 165 | 23 | 21 | 19 | 22 | 23 | 21 | 19 | 17 | 3 of 6 | 42.5 min | $16.98 |
| D4 | 167 | 23 | 22 | 22 | 22 | 22 | 20 | 17 | 19 | 5 of 6 | 42.7 min | $17.87 |

From D2 on, the totals move by 2 points per iteration, which is noise: a scenario moves by up to 3 points between iterations, both ways. I stopped after D4. Over the iterations C9 went from 1 pass in 6 to 5 in 6, and machine time fell by 28%.

**Best per scenario** (any iteration): s1 24 (D2), s2 22 (D4), s3 22 (D4), s4 23 (D2), s5 23 (D2, D3), s6 21 (D3), s7 19 (D3), s8 19 (D4). That sums to 173, but it is picked after the fact. The D4 table above is the honest one.

### Variance (D4r: s1, s3, s5 run again on D4's compiler)

| scenario | score D4 / D4r | C9 | machine time | cost | check runs |
| --- | --- | --- | --- | --- | --- |
| s1 | 23 / 24 | n/a / n/a | 1.4 / 1.5 min | $0.91 / $0.98 | 2 / 2 |
| s3 | 22 / 20 | pass / pass | 6.3 / 7.0 min | $2.67 / $2.52 | 4 / 4 |
| s5 | 22 / 23 | pass / pass | 4.0 / 3.6 min | $2.05 / $1.6 | 3 / 3 |

s1 23 → 24, s3 22 → 20, s5 22 → 23: one to two points either way, on the same compiler. The writer is where the variance lies, and it is about the size of the differences between D2, D3 and D4. Machine time and cost stay within about 25% between the two runs. The compiler itself is deterministic: the same model compiles to byte-identical files (checked with `diff -r` on two compiles).

## Size

| part | size |
| --- | --- |
| the writer's prompts | 2,514 words: `writer/GUIDE.md` 2,182, `prompt-1.md` 183, `prompt-2.md` 149 |
| the schema | `model.schema.json`, 661 words of descriptions |
| the worked example | `examples/talk/` (not a scenario): a 177-word source, a 759-line model |
| the compiler | 2,190 lines of TypeScript in `compiler/` (artifacts 512, chart 487, routes 308, compile 279, model 265, simulate 183, docs 110, schema-check 46) |
| the pipeline | `check.sh`, `run.sh`, `eval.sh`, `batch.sh`, `metrics.mjs`, `summarize.mjs`: 207 lines |
| reused, unchanged | the skill's `scripts/` (check.sh, layers, stand-in player) and the engine's `compileTable`/`evaluateTable` |

For comparison: the skill has 11,186 words of Markdown and 2,233 lines of scripts. Formalize has 15,464 words of prompts and 3,348 lines of code.

**The model next to the library it compiles to** (D4):

| scenario | model lines | processes | leaves (agent) | states | generated files | generated lines | generated paths | ratio |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s1 | 559 | 1 | 6 (0) | 7 | 14 | 1,946 | 8 | 3.5× |
| s2 | 814 | 1 | 11 (2) | 12 | 28 | 4,239 | 16 | 5.2× |
| s3 | 2,295 | 1 | 29 (16) | 30 | 76 | 12,757 | 36 | 5.6× |
| s4 | 1,123 | 2 | 13 (5) | 15 | 46 | 4,950 | 18 | 4.4× |
| s5 | 1,133 | 2 | 14 (4) | 17 | 32 | 5,357 | 13 | 4.7× |
| s6 | 1,102 | 2 | 12 (4) | 14 | 38 | 4,609 | 13 | 4.2× |
| s7 | 3,112 | 2 | 37 (24) | 39 | 70 | 11,598 | 13 | 3.7× |
| s8 | 1,980 | 2 | 27 (0) | 31 | 29 | 8,498 | 21 | 4.3× |

"Model lines" are pretty-printed JSON, and they include every `src` quote of the source. The generated lines include each process's copy of the 144-line stand-in player and `logs/compile.json`. The model is a quarter to a fifth of the library. More to the point, the writer never writes the parts that went wrong in the other approaches: transitions through composites, cell scoping, `creates`, required flags, re-ask and rounds rules, loop counters, stand-ins, path files and MAPPING's Cast.

## What the model could not express (departures), per scenario

From the writers' own `departures` (D4 models) and the D4 evaluations. "Recorded" means the writer listed it in the model.

- **s1:** "their manager": a form goes to the `manager` role, not to the requester's own manager (recorded).
- **s2:**
  - "the engineer who acknowledged": a role, with the name in the message (recorded).
  - The 15-minute deadlines are literal timers, so no generated path waits for them. The routes layer proves those routes, and RESULT.md says so.
- **s3:**
  - The reporter's reply ends the run (`waitingOnReporter`), and a new run resumes from the notes (recorded).
  - The maintainer overrides only where a form asks (recorded). "At any time" would need a withdraw form on every leaf. The compiler has no `interrupts` for that.
- **s4:** the two sub-agents are one child process routed by its axis, because a spawn starts one process for all items (recorded). An agent of one child can see a parent's input meant for the other.
- **s5:** none recorded. The form has no list field: the questions are eight fields. A child cannot end under its own end name when its agent runs out of rounds.
- **s6:** local ticket files go to the run's shared data, not the repository (recorded). They are written at once, with their numbers carrying the order (recorded).
- **s7:**
  - Lower layers are not forced to release before higher ones across parallel lanes (recorded).
  - Waits on CI or a publish job happen inside an agent step (recorded).
  - Batches are numbers, not separate agents (recorded).
  - The gate is written twice, for issue and version pull requests (recorded).
- **s8:**
  - Pure waits (IT's next working day, the send date, day one, the end of the week) are text in forms (recorded).
  - Withdrawal "at any point" works only where a form is open (recorded).
  - Named people are roles (recorded).

What recurs is what the schema lacks:
- a **pure wait** with nobody to answer;
- **cancel at any point** (`interrupts`);
- a form for **one particular person**;
- **list fields** in forms;
- **two kinds of child** from one spawn;
- **order between parallel children**.

The engine supports most of these, and the skill's `reference/shapes.md` and `waits.md` give their shapes. But each needs a new step kind and its own path generation, and none of the iterations added one. A pure wait also runs into the rules layer, which reports a table rule that never holds (`when: false`) as `NO CASE`.

## How the iterations changed the compiler

Each change came from the evaluations, and all of them are in the compiler: the writer's prompts changed only in small ways.

- **D1 → D2** (D1's findings: broken escalation, untested child loops, dropped paths, a C9 path with no input):
  - An absent file read in a rule threw `No such key` and killed s2's escalation and s3's `Settle`. `files["p"]` is now always guarded.
  - A path cap of 14 silently dropped routes. It was removed.
  - Generated paths are replayed through the engine's own `compileTable`/`evaluateTable` (`simulate.ts`). Only realizable paths are kept, and they get exact `vars`, `forms`, `files` and `children` checks. A form message whose expression fails is now a finding before any run, which is how s3's bug would have been caught.
  - Child processes get their own covering paths: their loops and bounds.
  - Decline paths are generated per form, not per end.
  - Parameter examples feed the generated and real-agent paths.
  - Stand-ins write only what their outcome requires.
  - Fakes got flags and one-shot answers, and git fixtures got commits and branches.
- **D2 → D3:**
  - Nested spawns: grandchildren's forms are answered.
  - Each child's branches are decided by its own parameters (s8's three teams).
  - `missing` and `childFailed` routes are generated.
  - The real-agent path answers every form and follows first outcomes.
  - Agent rule cases come from the replayed hops, so `check.sh` no longer depends on leftover traces.
  - `setup.sh` is now valid: it was one broken `&&` chain.
  - Two decisions on one unchanged value must agree in route search ("pins").
  - Phase advice was added to the guide.
- **D3 → D4:**
  - An outcome or answer that sets a literal, and a form answer's own condition, pin the values they set. This cut s3's unrealizable routes from 83 to about 50, and its C2 went from 0 to 3.
  - Every end with no realizable path is a `COVER` finding for the writer.
  - Start parameters a step reads are its inputs, so agents are shown them (s6's C9).

## Lessons

1. **A deterministic compiler removes whole classes of error.** No D library ever failed `cli validate --strict`. No transition, scope, `creates`, required flag or Cast row was ever wrong. C1 is 3 on every one of the 32 runs, and C7 on 30 of them. The faults that remained sit in the model's meaning (an expression, an example, a route choice) or in the compiler's path generator.
2. **The writer is fast and cheap.** A whole model takes one or two agent calls of 1–4 minutes. The writer makes about 3 check runs per scenario (3.1 on D4), against Formalize's 14–30 agent calls. Median machine time is 4 min and median cost about $2. On s3, D4 took 6.3 min and $2.67 for 22 points, against the skill's 18–22.5 min and Formalize fz4's 37.6 min and $11.29.
3. **The score is limited by the generated tests, not by the charts.** In almost every evaluation, the evaluator wrote paths of its own for the missing routes, and they passed on the unchanged library. C2 (path coverage) was the criterion lost most often. Generating paths from routes is easy. Generating data that makes a route happen is the hard part: decisions far apart that read one value, a child's branches that depend on what it writes later, an agent's verdict that steers the route. The replay through the engine's tables made the kept paths exact. But a route the generator cannot realize is dropped, so coverage depends on how consistent the model's examples are.
4. **Replay through the engine is the right verification for tables.** It is deterministic, it needs no run, and it catches expression faults that the rules layer misses (form messages). It also gives exact checks: final variables, composed file lines, child counts. It is the owner's "verify the triggers, not the paths" done with the engine's own evaluator.
5. **What the schema cannot say becomes a departure, and departures recur.** The same six gaps (see above) show up across scenarios. Each is a schema feature plus a path-generation case. Extending the schema helps, but the cost is in the generator, not in the chart.
6. **Hierarchy suffers.** The compiler dissolves phases that fail the validator's D5 test, and the writers then mostly stopped writing phases. C4 lost a point in most runs ("flat chart"). A compiler that keeps a phase whose steps produce its outcome, or that derives phases from shared data itself, would recover this.
7. **C9 failed mostly for reasons outside the library.** The causes were real-agent paths that contradicted their own request (fixed in D3 and D4), fakes that contradicted themselves, and one checker bug that several evaluators hit independently: the skill's `scripts/trace.mjs` does not count a job with status `started` as running, so `check.sh … claude` stops a real agent that stays quiet for 6 seconds. That bug is outside this folder, and I did not change it.

## Failures and their causes

- **D1 s7 (11), s2/s3 (16):**
  - Paths could not start (a required parameter had no example).
  - An absent file read threw in rules.
  - The path cap dropped routes.
  - In s7, a join cancelled sibling lanes at the first stop. `missing` now waits for every child.
- **D1/D2 s8 (16, 15):**
  - Children of different kinds were answered along one kind's route (fixed in D2→D3).
  - Grandchildren's forms went unanswered (fixed in D3).
- **D3 s3 (19, C2 0):** 83 of the generated paths were unrealizable. An agent's outcome fixed `mode` by a literal, and the route search ignored it (fixed in D4).
- **s7, every iteration (11–19):**
  - The `Lane` child's routes depend on values the child writes later, so the path generator cannot reach them. It decides a child's branches only from its start parameters.
  - Its real-agent run fails on fakes that contradict themselves (a comment never reads back; npm already serves the version).
  - This is the hardest source (1,328 words, 37–44 leaves) and D's weakest scenario.
- **Unverified runs** (D1: 4, D2: 1, D3/D4: 0): the writer ran out of check runs. After D1 the limit went from 4 to 6, and the layers stopped blocking the paths: both are reported side by side.

## Verification as the brief asks

- Static first:
  - `cli validate --strict` on every run;
  - the skill's layer 1 (routes) and layer 2 (rules), with hand cases the compiler generates from the decisions' examples, the form answers and the replayed agent hops;
  - the data check: a must-assign fixpoint on the model's graph, so every cell read is written on every route into its reader, else a `DATA` finding;
  - the replay of every generated path through the engine's tables.
- The branch `claude/quirky-bohr-jqqi84` (`check.sh --static`) had not landed during this work, so the data check and the replay are this alternative's own minimum.
- **One smoke run:** one `check.sh` run over the code-generated paths, with stand-ins.
- No agent writes a path.
- A layer finding does not stop the paths: both are reported.
- A speculative path (a child's own route, a child stopping short or failing) is kept only when it passes. The ones dropped are listed in `logs/speculative.txt` and RESULT.md.

## Did any agent read the evaluator's key?

I searched all 111 stream-json logs (writer and expert calls of D1–D4 and D4r, in the scratch work folders) for tool calls naming `expectations.md`, `evals/scenarios/` or `evals/runs/`, and for any tool result containing them. Writers worked in a scratch folder that held only `source.md`. Their prompts name only this folder's guide, schema and example, and their file reads were exactly those plus `source.md` and the questions.

There is one incidental exposure, in **D2 s8, fix call**. The writer grepped `packages/fsm.process` for engine semantics (`grep -rnE "allEnded|children…|cancel.*(child|spawn)" --include=*.md`). The 25 matching lines it got back include:
- one line of `evals/scenarios/s5-report-generation/expectations.md` (a re-spawn needs new keys);
- lines of `evals/runs/i1/s5…` and `i8/s4…` evaluations;
- `evals/iterations.md:557`, which names s8's hard spots ("absolute deadlines, a cancel allowed at any point of a phase…").

Nothing of s8's own `expectations.md` was read. That run scored 15, D's lowest s8 score, so I see no gain from it. No other run touched these paths. To close the hole, future writers would run with the repository out of reach (a copy of the D folder only).
