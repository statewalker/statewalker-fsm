---
name: fsm-process-fractal
description: Turn a written process (a procedure, runbook or agent skill) into a running @statewalker/fsm.process library by a fractal loop — a rough chart of stubs, a contract per part, then recursive refinement inside fixed contracts, restarting at the owning level when a contract must change.
---

# Fractal: from a process description to a running FSM process

You turn a **source** into a **process library** (charts with CEL event tables, prompts, stand-ins) that passes `check.sh --static`. You work coarse to fine: the whole process first as **stubs**, then a **contract** per part, then each part refined inside its contract, recursively. A refinement that needs a contract change stops, changes the contract where it is owned, and restarts from there.

`<base>` is `.claude/skills/fsm-process-from-description/`: use its `reference/` and `scripts/` as they are; its Steps are replaced by the loop below. `<f2>` is this folder.

```sh
FSM="node <repo>/packages/fsm.process/scripts/cli.mjs"
K="node <f2>/scripts/contract.mjs"
<base>/scripts/check.sh --static <work>      # validate --strict, reachability, rule cases, data flow; no run
$FSM scopes <work>/processes --flows          # cells, scopes, composite contracts, data-flow edges
$FSM sequence <work>/processes                # Mermaid sequence diagram
$K show <work>        # every part's contract as the chart has it (reads, writes, outcomes, spawns); stubs marked
$K freeze <work> [<part>…]   $K diff <work>   # freeze contracts; compare the chart against them
$K extract <work> <Proc/State>   $K splice <work> <Proc/State> <file>   # a part's JSON out and back (sub-agents)
<f2>/scripts/ask-owner.sh <work> <questions.md>   # the process owner answers
```

Work folder: `MAPPING.md`, `CONTRACTS.md`, `contracts.json` (frozen, by `$K`), `processes/<Name>/`, `parts/`, `paths/` (generated), `RESULT.md`.

**Tables only.** Every leaf is a CEL events table (`<base>/reference/tables.md`; engine examples `packages/fsm.process/examples/processes/Proposal/`, `Newsletter/` + `NewsSection/`). Write no triggers or handlers: skip `code.md`, and where a reference shows trigger code, write the table rule. Stand-ins are data (`scripted/standins.json`, tables.md, end).

**Read** `<base>/reference/chart.md`, `tables.md`, `testing.md` ("The static check"), `reference/stub.md` and `reference/contracts.md` here. Once you know the source's kinds of stage, also: a person → `people.md`; agent work or the source is an agent skill → `agents.md`; per-item or simultaneous work, a reused step → `children.md`; an outside system → `outside.md`; a wait or timer → `waits.md`; modes, a rule at any time, a cancel anywhere → `shapes.md`. Read the engine rules at the top of `<base>/SKILL.md` ("Engine rules every process needs").

## The loop

A **part** is a state or a child process. Its **level** is its depth (the root's states are level 1). Its **owner** is its parent: the part whose contract a change of it may touch.

1. **Rough.** Read the source whole once. Write `MAPPING.md` (base SKILL step 1's rows, shape `<base>/example/MAPPING.md`: stages quoted, otherwise/ends/loops, outside resources, `Cast`). Draw the root with every moving part as one stub (`reference/stub.md`): a person's act, an agent's work, a decision, a wait, a group of steps with one purpose, and a per-item or parallel part as a stub child process spawned per item. Each stub has an imperative `description`, an `outcome` (a fact a rule can check), one event per result the source names (one fact each), and `inputs`/`outputs` for the cells it reads and writes. Done when `check.sh --static` prints `static: ok`.
2. **Contracts.** Write `CONTRACTS.md` (`reference/contracts.md`): a row per part. Check with code only: `$K show` lists the same reads, writes and outcomes as the rows; `scopes --flows` has an edge for each hand-off the source names and none it does not; `sequence` shows the source's order. Questions where the source is ambiguous and the answer changes a contract go to the owner now (`ask-owner.sh`); record each answer. Then `$K freeze`. Done when the three agree with the rows and `static: ok`.
3. **Refine, recursively.** Take each stub of the shallowest level, in the source's order. Replace it, inside its frozen contract, by what it does:
   - **one act** (one form, one agent call, one decision, one write, one spawn): the real table leaf. A leaf: stop.
   - **several acts**: inner states, each a stub with its own contract row; a composite only where they share cells (chart.md); otherwise put them in the parent in its place and add the group to `contracts.json` `"groups"` (`reference/contracts.md`). Freeze the new parts, then refine them the same way.
   After each part: `$K diff` and `check.sh --static`. Done for a part when the diff says nothing of it or anything above it, and the static check is ok.
   **Sub-agents** (the Agent tool) may refine independent parts at once: parts in their own process folder, or a part you `extract` to `parts/<Key>.json` (it edits that file only; you `splice` it back). Give each the source path, its part's contract row, the files it may change, and this rule: "do not change the contract; if you must, change nothing and reply `CONTRACT CHANGE: <part> <what> because <source words>`". Check its result with `$K diff` and `static` yourself.
4. **A contract change restarts at its owner.** When a part cannot be refined inside its contract (it needs a cell it does not read, writes one up it did not, adds or loses an outcome, needs a parameter), stop refining. Add a change-log row (`reference/contracts.md`), revise the contract at the owner, and the contracts of the siblings it touches (`scopes --flows` names them), re-freeze, and restart step 3 from the owner's level, at the root when the change crosses it. Redo only the parts whose contract changed, and their insides. **Round limit:** three restarts per level; a fourth need is accepted as it stands, logged, and reported unconverged in `RESULT.md`.
5. **Converge** when a full pass changes no contract and `$K diff` prints `STUBS none`. Then finish:
   - `Goals` in `MAPPING.md` (base SKILL step 3), then `<base>/scripts/check.sh --mapping <work>` prints `MAPPING.md: ok`;
   - every agent state has its prompt, its stand-in rows and `agent.tier`/`agent.effort` (agents.md, tables.md);
   - `check.sh --static --paths <work>`: `static: ok`, the generated paths pass; report its `not generated` lines;
   - the real agent, base SKILL step 5b (none: "none: no agent states");
   - `RESULT.md`: base SKILL step 6, plus the levels reached, the restarts (from the change log) and `cli sequence` as Mermaid.

When a check fails, fix the earliest wrong artefact (mapping, contract, chart) and rerun from there.
