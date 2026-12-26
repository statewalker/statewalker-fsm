Write the work folder's **report**, lint it, and **export** the work folder.

Read only these: `model/model.json` (inventory with the source's quotes, Cast, data, outside systems, states, ends, loops), `model/events.json`, `model/answers.json` (the answers, by round, each with its `question`, `kind` and `by`), `out/logs/chart-texts.json` (every state key, event key and text, and outcome of the charts), `out/logs/check/summary.txt`, `out/logs/coverage.json` (the static check's counts: states reached, ends witnessed, cases, reads checked, errors and warnings, the generated paths' line, the agent states), `out/logs/size.json` (the table leaves and rules, uses of `${}`, `spawn` and `write`, and the agent states by tier and effort, per process), `out/logs/residue.json` (the departures) and, when `verified` is not true, `checkTimedOut` (in your inputs when the check ran out of time) and `stageFailures` (in your inputs when a stage failed). A file a failed stage never wrote is absent: report what is there. Do not run the check on `out/` again: its summary is current (the export is checked once, below). Do not open the charts: these files hold all the report needs, and the lint below names any key you missed. `target` and `verified` are in your inputs, `fsmCli`, `checkScript` and `skillDir` under "Where this state sits". Your model, read with `cat`: `<skillDir>/example/MAPPING.md`.

## `out/MAPPING.md`

- `# MAPPING`, then a `## Stages` table `| source | state | kind |`: one row per stage of the source, its words quoted, the state (`Process/State`, backticked) and its kind (a person's step, a decision, agent work, a wait, per-item work, a parallel group). Rows the source does not name (a router, a join, an implied check) say `(engine)` with the sentence they serve.
- Rows also for each sentence the chart moves or leaves out (where and why: `out of scope` with its reason), each "done when" with its checking state, each "otherwise" with its route, each end with what the source requires on every route in, each loop with its bound, each outside resource with its fake, each conflict with the order chosen.
- `## Cast` table `| role | states | sends |`: each role (alternatives share a row, `clerk / deputy`), the starting one marked `(starts the run: <Process>)`, a role the run waits for or an end hands to marked `out of run`; `states` backticks its states, `sends` backticks its events (`` `done` (`Close`) `` for an event of one state only). Rows `(check, decision, clock)` and `(handler, join)` send the engine-side events. Each event of a state has exactly one sender.
- `## Goals`: a bullet per fact of the root's and each composite's outcome, naming the state or child producing it, and for the root every end it can end on, backticked (engine ends too: `` `failed` ``, `` `checkFailed` ``).
- Every state key and event key of every chart appears in `MAPPING.md` under its own name.

Lint it: `bash "<checkScript>" --mapping out > out/logs/mapping.txt 2>&1`, fix each line it prints, and run it again until it prints `MAPPING.md: ok`.

Then make the summary current: the static check ran before `MAPPING.md` existed and holds no `MAPPING.md` line. Rewrite `out/logs/check/summary.txt` with `out/logs/mapping.txt`'s line (`MAPPING.md: ok`) first, every other line kept:

```sh
{ cat out/logs/mapping.txt; grep -v '^MAPPING\.md' out/logs/check/summary.txt; } > out/logs/check/summary.new && mv out/logs/check/summary.new out/logs/check/summary.txt
```

## `out/RESULT.md`

Name every file of the work folder as it will be in the export, without the `out/` prefix (`logs/check/summary.txt`, `fixtures/bin/gh`): the export copies `out/`'s content to `target`.

- The check's summary (`out/logs/check/summary.txt` as rewritten above, quoted), and whether the static check found no error (`verified`); when not, its `ERROR` lines, each quoted, or, when `checkTimedOut` is set, a `## Unverified` section saying the check ran out of time (its reason) and that the work so far is exported unproved.
- When `stageFailures` is set, a `## Stage failures` section: each failed stage (its `stage`) and its `reason`, and that the work so far is exported unproved (`STAGE FAILED` lines head the summary). With no library (`processes` absent: the design failed before its merge), `MAPPING.md` holds the model's stages, Cast and Goals alone, the lint is skipped, and `## Sequence` holds a `sequenceDiagram` with no line.
- When `advisories` is set, a `## Contested checks` section: each one's `stage`, its `check` and its `reason` (contested with a reason, or left standing at the stage's bound): what no stage settled, for the owner to judge.
- `## Verification`: from the final check's `out/logs/check/summary.txt`, quoted as they stand there: the `static:` line (processes, states reached, ends witnessed, table leaves and cases, reads checked), each `ERROR` and `warn` line, and the `paths:` line with each generated path's line (one per reachable end, each end a person's decision makes included, per decision branch and per loop through a person, each run once; `not generated` with its reason). Quote this summary only, never `out/logs/layers.txt` (Validate's earlier run, before the hand cases and the generated paths). Say what this proves: every state and end reachable from the start (each with a witness), every trigger deterministic and able to produce the events its transitions need, every read written on the way in, and each generated path run to its end; and that no path was written by an agent. `Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.` last.
- `## Questions`: a table `| id | question | answer | kind | answered by |`, one row per answer of `model/answers.json` (its `question`), except that an answer with `mergedWith` is no row of its own: its id goes in the `id` cell of the answer it was merged with (`cast:head-declines (also gap:no-decline:HeadApproval)`), so a duplicate question is listed once, `kind` `fact` or `assume`, `answered by` `expert` when `by` is `expert`, else `owner agent`; then each question left open. Every `assume` is an assumption of the result: give its reason.
- Each outside resource and its fake; each ambiguity of the source and the decision taken.
- `## Sequence`: how the processes interact, read off the definitions with no run: the output of `node <fsmCli> sequence out/processes` (a Mermaid `sequenceDiagram`: the forms asked, the agent calls with the cells they read and write, the spawns and the shared data) in a ```` ```mermaid ```` block, unchanged.
- `## Library`: the line `Tables only: <n> table leaves, <m> rules, no code.`, then from `out/logs/size.json`, per process the table leaves and rules, the `${}`, `spawn` and `write` uses, and the agent states by tier and by effort (`byTier`, `byEffort`).
- `## Departures`: each entry of `out/logs/residue.json` (what the source says that the tables do not express, and what the library does instead), those with `routes` marked as asked of the owner, with the answer; `None: the tables express the whole source.` when there is none.
- The next step: when `coverage.json` lists agent states, a run of the library with the real agents on a real input; else none.

## Export, then the receiver's check

Write `out/RESULT.md` with a `## Export check` section left to fill, export, then run on the export exactly what its receiver runs (the library with its paths, `paths/`, and its players, `processes/*/scripted/`, as Check left them), and write each exit code:

```sh
mkdir -p "<target>" && cp -R out/. "<target>/" && rm -rf "<target>/.home" "<target>/.formalize"
CHECK_LIMIT=120 FSM_CLI="<fsmCli>" timeout 540 bash "<checkScript>" "<target>" > .scratch/export-default.txt 2>&1; a=$?
CHECK_LIMIT=120 FSM_CLI="<fsmCli>" timeout 540 bash "<checkScript>" --static --paths "<target>" > .scratch/export-static.txt 2>&1; b=$?
bash "<checkScript>" --mapping "<target>" > .scratch/export-mapping.txt 2>&1; c=$?
printf 'default: exit %s\nstatic --paths: exit %s\nmapping: exit %s\n' "$a" "$b" "$c" > out/logs/export-check.txt
```

Fill `## Export check` with the three lines of `out/logs/export-check.txt`, quoted as they stand. When one is not `exit 0`, add a `## Unverified` section naming the command and the last lines of its output (`.scratch/export-*.txt`): the library is exported unverified, whatever `verified` says. Then copy the final `out/RESULT.md` and `out/logs/export-check.txt` into the export (`cp out/RESULT.md "<target>/RESULT.md"; cp out/logs/export-check.txt "<target>/logs/"`).

Return the variable `exportedTo`: the target path, as given.

Done when `out/MAPPING.md` and `out/RESULT.md` exist, every end and loop of the model is named in `MAPPING.md`, `out/logs/mapping.txt` holds `MAPPING.md: ok`, `out/logs/check/summary.txt` holds it in place of the check's `MAPPING.md` lines, `<target>` holds the work folder, and `out/logs/export-check.txt` the exit code of each of the three commands run on it.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
