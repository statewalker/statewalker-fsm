# F1: the fractal loop as an HFSM formalizer

**The approach** (the owner's words): "Create a very rough HFSM process definitions with very approximative definition of all moving parts in a simplest possible way, and progressively iterate over individual parts to align their interactions. The first iteration is a rough definition of simple contracts to isolate parts. All iterations should recursively adjust the internal structure. If this internal work changes the contract, then the process re-starts from the top level."

F1 is a formalizer library (`processes/`) that runs on the engine (`@statewalker/fsm.process`) and turns a written process into a process library.

## Terms

- **Part**: one moving part of the process (a workflow, a lifecycle, a phase) as one state of its parent.
- **Contract**: what a part's parent fixes for it: its inputs, outputs and exits (variable names, events).
- **Level**: a depth of refinement. Level 0 is the root (`Fractal`), level n is `Part<n>`.
- **Restart**: a part cannot keep its contract and proposes a change; the level owning the contract revises it and refines again every part whose contract changed.
- **Placeholder**: `{ "key": "<Id>", "part": true }` in a draft: a stretch still too coarse, left as a sub-part with its own contract.
- **Stub**: a placeholder as a checkable leaf (an agent leaf with the contract's inputs, outputs and one event per exit), for the code checks.

## The loop

```
Fractal (level 0)
  Setup → Questions → [Ask the owner] → Rough → Slice → Refine ══╗ one Part1 per part, in one wave
                                         ↑          ↓            ║
                                       Revise ← Gather ←═════════╝ a proposal: restart (bounded, maxRounds)
                                                    ↓ converged
                          Merge → Check → Verify ──fault──→ Slice (the parts the errors name, at most twice)
                                                    ↓
                                                  Report → Done
Part<n> (level n; the same definition at every level)
  Prepare → Draft ─proposes─→ Publish (ends proposed: the parent owns the contract)
              ↓ drafted
            Split ─leaf─→ Assemble → Publish (ends refined)
              ↓ split
            SubSlice → Sub ══ one Part<n+1> per sub-part, in one wave
              ↑          ↓
            Revise ← Gather ─converged─→ Assemble
              └─escalates─→ Assemble → Publish (ends proposed: the change crosses this part's contract)
```

1. **Rough** (one agent call, big/high): the whole process at its coarsest level, `rough.json`: the parts with purpose, outcome, source lines, roles, inputs, outputs and exits; the crossing variables; the top transitions and ends. Nothing inside a part.
2. **Contracts, checked by code.** The agent runs `tools/skeleton.mjs`: it builds the coarse library (each part a stub) and checks it with code only: `roughProblems` (ids, exits routed, one writer per variable, every input produced on every route, merge.ts's `routeSeams`), `cli validate --strict`, `check.sh --static` (reachability, data flow), `cli scopes --flows` and `cli sequence`. Rough's trigger re-runs the pure checks itself and reads the tool's findings.
3. **Refine, recursively.** Slice gives each part an item with its contract as its fixed boundary; Refine spawns one `Part1` per part in one wave. Each Part drafts its internal states as tables from its source lines (Draft, normal/high), checks them with code (`tools/harness.mjs`: the part alone in a harness, its placeholders as stubs, `validate`, and `partProblems`: exits exactly the contract's, reads only its inputs, writes every output, each sub-part routed and fed), and spawns a `Part<n+1>` per placeholder, in one wave. Leaves are one action, one form or one agent call. `Part3` is the deepest level: no placeholders.
4. **Contract change means restart.** A part that cannot keep its contract does not change it: it writes `proposal.json` and ends `proposed`. Its parent's Gather logs it as a restart (who asked, what, why) and Revise (the parent's own agent) accepts it, changing every contract it touches, or rejects it with a reason; SubSlice/Slice then re-refines exactly the parts whose contract changed (and the rejected ones, told to keep their contract). A change that crosses the parent's own contract is escalated: the parent ends `proposed` in turn, so a change propagates up to the level owning it, then down again. Rounds per level are bounded (`maxRounds`, default 2); proposals left at the bound are logged `unresolved`.
5. **Converge** when a full pass leaves no proposal. Merge assembles the fragments with Formalize v1.2's `mergeLibrary` (merge.ts, reused unchanged: seams, roles, declared shared cells), stubs any part left unrefined, then **flattens every composite that hides no data** (`flattenD5`: the validator's D5 rule, so the recursion's composites survive only where their states share cells). Check runs `tools/final-check.sh` (validate --strict, `check.sh --static --paths`, scopes, sequence); Verify (code) sends each error to the part owning the states it names, at most twice; Report writes MAPPING.md and RESULT.md (with the hierarchy, every restart, and the sequence diagram) and exports.

**Why Part1..Part3**: the engine refuses a spawn cycle (validator B3: a process cannot spawn itself), so `src/build.mjs` writes the one refinement process (`src/part/`) once per depth; only the deepest lacks the sub-part states. The level of a call is then readable from its process name, which `harness/levels.mjs` uses.

**What the agents do, and what code does.** Agents: Questions (normal/medium), Rough and the root's Revise (big/high: design of the whole), Draft and a Part's Revise (normal/high: design of one part from a fixed contract), Check (small/low: only runs the script, since handlers have no host access), Report (normal/medium). Code: every check, every route, slicing, gathering, inlining, merging, flattening, routing the final faults. Checks are hard only where they are certain (unparseable files, missing outputs, validator errors, contract errors proved by code); `advisory:` lines pass at the bound.

**Never lose work**: a part that fails its check three times is still assembled and published (marked); a failed child leaves its last fragment, or the part is stubbed; a failed Revise or Check goes on to Merge or Report; the driver stages the root's files when the run did not export.

## Files

- `src/`: the sources. `lib/f1.ts` (the fractal's pure functions), `lib/merge.ts` (Formalize v1.2's, copied unchanged), `fractal/` and `part/` (handlers and triggers), `prompts/`, `tools/` (the host tools the agents run), `scripted/` (stand-ins), `build.mjs`.
- `processes/`: the built library (`node src/build.mjs`): `Fractal`, `Part1`, `Part2`, `Part3`.
- `harness/run-f1.sh <tag> <scenario>`: a run end to end (fresh home, expert answers every form, metrics, staging into `evals/runs/<tag>/<scenario>/`); `harness/levels.mjs`: per-level measures; `harness/bin/claude`: a shim holding at most 3 `claude` processes at once machine-wide; `harness/expert-form-prompt.md`.
- `RESULTS.md`: the results.

## Run it

```sh
node src/build.mjs                                    # writes processes/
node <repo>/packages/fsm.process/scripts/cli.mjs validate --strict processes
bash harness/run-f1.sh F1x s1-purchase-request        # S=<scratch> to move the work folders
```

The scripted self-run (stand-ins, no agent): build into a fresh home and `cli start Fractal --params '{"source":"x","target":"<dir>","fsmCli":"x","checkScript":"x","skillDir":"x"}'`, answer the one form; it ends `formalized` after a restart: Review (level 2) proposes an input, Handle (level 1) escalates it, the root revises the contracts and refines Intake and Handle again.
