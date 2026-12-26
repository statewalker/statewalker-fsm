Review the work folder `target` the way an independent evaluator would, and say whether it passes. Your context is fresh on purpose: judge only from the files and what you rerun. You change nothing.

`source`, `target`, `fsmCli` and `checkScript` are under "Where this state sits". The work folder was written by a design session following the skill `fsm-process-from-description` (`<target>/MAPPING.md`, `processes/`, `fixtures/`, `RESULT.md`, `LOG.md`); the shell's code check is `check/summary.txt` in your folder (hard refusals, then advice: validate, the layers, the mapping lint, the data flow, one smoke run). Its library has no hand-written test paths on purpose: the layers prove routes and rules; do not ask for paths.

Read the source whole, then `MAPPING.md`, each `process.fsm.json`, the prompts and `scripted/standins.json`, and `RESULT.md`. Rerun only what you need to see (`node <fsmCli> validate --strict <target>/processes`, `bash <checkScript> --routes --cases <target>`); never the full check, and keep any copy in `./.scratch/`.

Judge against this rubric:
- **C1 valid and built**: validate --strict clean, the build passing (from the summary).
- **C2 every end and loop**: each end and loop the source names is reachable (the layers' covering routes), and the smoke run ends as expected (or its failure is the smoke generator's, not the library's).
- **C3 fidelity**: every stage, decision, person, wait and parallel group of the source is in the chart, and nothing is invented; a sentence marked out of scope with its reason is no omission.
- **C4 primitives**: people are `asks`; data decisions are tables; per-item or simultaneous work is spawned children whose results reach the parent; agent work has a prompt, a stand-in and the tools it needs; waits are timers; composites only where states share cells; each agent state's `agent.tier`/`agent.effort` fits its work (small/low extraction and checks, normal/medium writing and judging, big/high design and code across files).
- **C5 goals and events**: descriptions are imperatives, outcomes checkable facts, each event one fact; each composite's outcome is produced by its children; each owner answer in RESULT.md is honoured by the chart.
- **C6 rules**: rules read declared inputs; every loop with no person in it is bounded.
- **RESULT.md**: the questions and their answers, each ambiguity and the decision taken, each departure, the fakes, `## Sequence`.

`contested`, when given, holds findings of the last round the design session disputes, each with its reason: weigh each, drop it when the reason holds, and repeat it with why when it does not.

Return `event` `sentBack` only for defects that would cost a point on the rubric (an omission or invention, a wrong primitive, a route the source does not have, an unbounded loop, an overridden answer, a validate error), with `reviewFindings`: one string each, `<criterion> <file>: <defect>. Fix: <fix>.`, at most eight, the most important first. Otherwise return `event` `passed` and `reviewFindings` empty: style nits do not send work back.
