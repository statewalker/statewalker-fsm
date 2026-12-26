Write the work folder's **report**, lint it, and **export** the work folder.

Read only these: `model/model.json` (inventory with the source's quotes, Cast, data, outside systems, states, ends, loops), `model/events.json`, `model/answers.json` (the answers, by round, each with its `question`, `kind` and `by`), `out/logs/chart-texts.json` (every state key, event key and text, and outcome of the charts), `out/logs/check/summary.txt`, `out/logs/coverage.json` (the `state:event` pairs each path took, those no path took, the agent states, the `real-*` paths), `out/logs/size.json` (the table leaves and rules, uses of `${}`, `spawn` and `write`, and the agent states by tier and effort, per process), `out/logs/residue.json` (the departures), `out/logs/layers.txt` (the verification layers) and, when `verified` is not true, `model/verify.json` (or `checkTimedOut`, in your inputs when the check ran out of time). Do not run the check again: its summary is current. Do not open the charts or the paths: these files hold all the report needs, and the lint below names any key you missed. `target` and `verified` are in your inputs, `checkScript` and `skillDir` under "Where this state sits". Your model, read with `cat`: `<skillDir>/example/MAPPING.md`.

## `out/MAPPING.md`

- `# MAPPING`, then a `## Stages` table `| source | state | kind |`: one row per stage of the source, its words quoted, the state (`Process/State`, backticked) and its kind (a person's step, a decision, agent work, a wait, per-item work, a parallel group). Rows the source does not name (a router, a join, an implied check) say `(engine)` with the sentence they serve.
- Rows also for each sentence the chart moves or leaves out (where and why: `out of scope` with its reason), each "done when" with its checking state, each "otherwise" with its route, each end with what the source requires on every route in, each loop with its bound, each outside resource with its fake, each conflict with the order chosen.
- `## Cast` table `| role | states | sends |`: each role (alternatives share a row, `clerk / deputy`), the starting one marked `(starts the run: <Process>)`, a role the run waits for or an end hands to marked `out of run`; `states` backticks its states, `sends` backticks its events (`` `done` (`Close`) `` for an event of one state only). Rows `(check, decision, clock)` and `(handler, join)` send the engine-side events. Each event of a state has exactly one sender.
- `## Goals`: a bullet per fact of the root's and each composite's outcome, naming the state or child producing it, and for the root every end it can end on, backticked (engine ends too: `` `failed` ``, `` `checkFailed` ``).
- Every state key and event key of every chart appears in `MAPPING.md` under its own name. A row naming a path's check (`` path `<name>` `route` ``) must hold against that path file.

Lint it: `bash "<checkScript>" --mapping out > out/logs/mapping.txt 2>&1`, fix each line it prints, and run it again until it prints `MAPPING.md: ok`.

Then make the summary current: the check ran before `MAPPING.md` existed, so its `MAPPING.md …` lines are stale. Rewrite `out/logs/check/summary.txt` with those lines replaced by `out/logs/mapping.txt`'s (`MAPPING.md: ok`), every other line kept:

```sh
{ cat out/logs/mapping.txt; grep -v '^MAPPING\.md' out/logs/check/summary.txt; } > out/logs/check/summary.new && mv out/logs/check/summary.new out/logs/check/summary.txt
```

## `out/RESULT.md`

Name every file of the work folder as it will be in the export, without the `out/` prefix (`logs/check/summary.txt`, `fixtures/bin/gh`): the export copies `out/`'s content to `target`.

- The check's summary (`out/logs/check/summary.txt` as rewritten above, quoted), and whether every path passed (`verified`); when not, the failing paths and their causes from `model/verify.json`, or, when `checkTimedOut` is set, a `## Unverified` section saying the check ran out of time (its reason) and that the work so far is exported unproved.
- Each path and the end it reaches.
- `## Questions`: a table `| id | question | answer | kind | answered by |`, one row per answer of `model/answers.json` (its `question`), except that an answer with `mergedWith` is no row of its own: its id goes in the `id` cell of the answer it was merged with (`cast:head-declines (also gap:no-decline:HeadApproval)`), so a duplicate question is listed once, `kind` `fact` or `assume`, `answered by` `expert` when `by` is `expert`, else `owner agent`; then each question left open. Every `assume` is an assumption of the result: give its reason.
- Each outside resource and its fake; each ambiguity of the source and the decision taken.
- `## Verification layers`: from `out/logs/layers.txt` (the layers' own lines, quoted), three lines: routes (the `routes:` line: pairs and covering routes per process, and the findings), rules (the `cases:` line: table leaves, cases, those from `cases.json`, and the findings), and the data-flow crossings (the `paths-needed:` line: crossings, how many a path checks, the paths it keeps of all), then each `NEEDED` crossing left; `Agents: measured only by real-* runs.` last.
- `## Sequence`: how the processes interact, read off the definitions with no run: the output of `node <fsmCli> sequence out/processes` (a Mermaid `sequenceDiagram`: the forms asked, the agent calls with the cells they read and write, the spawns and the shared data) in a ```` ```mermaid ```` block, unchanged.
- `## Coverage`: the pairs `out/logs/coverage.json` lists as `untaken` (a route no path takes), each with why (a failure only a real agent or outside system gives, or a gap to fill; for a pair in its `reasons`, the reason the paths' stage gave).
- `## Library`: the line `Tables only: <n> table leaves, <m> rules, no code.`, then from `out/logs/size.json`, per process the table leaves and rules, the `${}`, `spawn` and `write` uses, and the agent states by tier and by effort (`byTier`, `byEffort`).
- `## Departures`: each entry of `out/logs/residue.json` (what the source says that the tables do not express, and what the library does instead), those with `routes` marked as asked of the owner, with the answer; `None: the tables express the whole source.` when there is none.
- The next step: only when `coverage.json` lists agent states and a `real-*` path, a run with the real agent (`check.sh <work> claude real-<path>`, naming that path); else none for agents.

## Export

```sh
mkdir -p "<target>" && cp -R out/. "<target>/" && rm -rf "<target>/.home"
```

Return the variable `exportedTo`: the target path, as given.

Done when `out/MAPPING.md` and `out/RESULT.md` exist, every end and loop of the model is named in `MAPPING.md`, `out/logs/mapping.txt` holds `MAPPING.md: ok`, `out/logs/check/summary.txt` holds it in place of the check's `MAPPING.md` lines, and `<target>` holds the work folder.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
