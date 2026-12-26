**Total: 22 / 24, C9 pass.** I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 3 | 3 | 2 | 2 | 3 | 3 | 3 | pass |

- **Reruns:** all 17 scripted paths pass on both fresh copies, with the same ends, instance counts and files. `check.sh` still exits 1, only because of its two `AMBIGUOUS` lines.
- **Real agents:** `real-reviewed` ended as expected, and all five agent states passed on their first call. The report is sound: it quotes the spec, cites each standard and labels its one smell as a judgement call.
- **C4 lost a point:** the model has no phases, so `CodeReview` is eight states in a row.
- **C5 lost a point:** three decision states have outcomes that describe a route, not a fact that can be checked.

## Findings that matter most
1. **The report checks barely test the report.** Every path ending `reviewed` checks only the two headings. I replaced the "no spec available" note and renamed the summary line, and both paths I reran still passed.
2. **Stages that share data have no phase.** `PinDiff`, `FindSpec` and `FindStandards` see only the root's context. The writer had a `SpecSource` phase and removed it while clearing findings.
3. **The route for an axis with no valid report is untested.** The compiler generated a path for it, but with stand-in rows that can't take that route, then dropped it. The route works when I probe it with a malformed row.

## What the model could not express
- **One departure:** the two sub-agents are one child process routed by its axis, because a spawn starts one process for all its items. Behaviour is unaffected: both reviews run at once, each with only its own inputs.
- **Missing from the library:** nothing the source asks for.
- **Left to the agents, unchecked:**
  - `CODING_STANDARDS.md` and `CONTRIBUTING.md` are listed when they exist.
  - A bad ref or an empty diff is really so. No path plays the empty diff.

## Top three changes to the compiler
Only the first would have raised this score (C4). The other two make the path checks stronger. All files are under `alternatives/D-compiler/`.

1. **`writer/GUIDE.md` and `compiler/compile.ts`:** report steps that share cells but have no phase. Tell the writer to move a cell flagged by D2 (declared higher than it is used) into its phase, not to delete the phase.
2. **`compiler/simulate.ts`:** fill the shared data from the children's write steps, and check the literal lines a report produces.
3. **`compiler/artifacts.ts`:** give one child malformed or failing rows when a path needs a missing result.
