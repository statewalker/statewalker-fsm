Write the work folder's **report**, lint it, and **export** the work folder.

Read `source.md`, `model/model.json` (inventory, Cast, data, outside systems, states, ends, loops), `model/events.json`, `model/questions.json` (questions left open), `model/answers.json` (the answers, by round, each with `kind` and `by`), `model/verify.json` and `out/logs/check/summary.txt`, and the charts in `out/processes/`. With `read_data`, read `target`, `checkScript`, `skillDir` and `verified`. Your model, read with `cat`: `<skillDir>/example/MAPPING.md`.

## `out/MAPPING.md`

- `# MAPPING`, then a `## Stages` table `| source | state | kind |`: one row per stage of the source, its words quoted, the state (`Process/State`, backticked) and its kind (a person's step, a decision, agent work, code, a wait, per-item work, a parallel group). Rows the source does not name (a router, a join, an implied check) say `(engine)` with the sentence they serve.
- Rows also for each sentence the chart moves or leaves out (where and why: `out of scope` with its reason), each "done when" with its checking state, each "otherwise" with its route, each end with what the source requires on every route in, each loop with its bound, each outside resource with its fake, each conflict with the order chosen.
- `## Cast` table `| role | states | sends |`: each role (alternatives share a row, `clerk / deputy`), the starting one marked `(starts the run: <Process>)`, a role the run waits for or an end hands to marked `out of run`; `states` backticks its states, `sends` backticks its events (`` `done` (`Close`) `` for an event of one state only). Rows `(check, decision, clock)` and `(handler, join)` send the engine-side events. Each event of a state has exactly one sender.
- `## Goals`: a bullet per fact of the root's and each composite's outcome, naming the state or child producing it, and for the root every end it can end on, backticked (engine ends too: `` `failed` ``, `` `checkFailed` ``).
- Every state key and event key of every chart appears in `MAPPING.md` under its own name. A row naming a path's check (`` path `<name>` `route` ``) must hold against that path file.

Lint it: `bash "<checkScript>" --mapping out > out/logs/mapping.txt 2>&1`, fix each line it prints, and run it again until it prints `MAPPING.md: ok`.

## `out/RESULT.md`

- The check's summary (`out/logs/check/summary.txt`, quoted), and whether every path passed (`verified`); when not, the failing paths and their causes from `model/verify.json`.
- Each path and the end it reaches.
- `## Questions`: a table `| id | question | answer | kind | answered by |`, one row per answer of `model/answers.json` (question text from `model/questions.json` or the model), `kind` `fact` or `assume`, `answered by` `expert` when `by` is `expert`, else `owner agent`; then each question left open. Every `assume` is an assumption of the result: give its reason.
- Each outside resource and its fake; each ambiguity of the source and the decision taken.
- What is untested (a route no path takes, a state no real agent ran), and the next step: a run with the real agent (`check.sh <work> claude real-<path>`).

## Export

```sh
mkdir -p "<target>" && cp -R out/. "<target>/" && rm -rf "<target>/.home"
```

Return the variable `exportedTo`: the target path, as given.

Done when `out/MAPPING.md` and `out/RESULT.md` exist, every end and loop of the model is named in `MAPPING.md`, `out/logs/mapping.txt` holds `MAPPING.md: ok`, and `<target>` holds the work folder.
