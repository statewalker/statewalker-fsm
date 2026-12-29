I scored this run 18 out of 24. `evaluation.md` and `evaluation.json` are in the work folder.

```json
{ "scores": { "C1": 3, "C2": 1, "C3": 1, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 18, "C9": "n/a" }
```

C9 does not apply: the process has no agent states, so there are no tiers to judge and no prompt section to quote. That fits the source, where every act belongs to a person.

**Rerun results:**
- **Paths:** 36 of the 38 delivered paths pass as delivered. The other two wait on the real 5-minute and 30-minute timers, and pass once `short.ts` shortens them.
- **Reproducibility:** the two copies match on all 38 paths, in files and instance counts.
- **C2 is a judgement call:** all ends and chart loops have a path, but only one of the ten minimum storylines is fully covered. Six are partly covered and three are missing. Going by the storylines alone would give 0.

## Three findings that matter most
1. **The end of the call does not end the other duties.** Four people must each report it, and an escalated severity stays inside one duty. The model says concurrent children cannot stop each other, but the engine can do it: one added rule reading shared data closed the scribe's form, and the run ended normally.
2. **The generated paths follow the chart, not the source's storylines.** The main path declines the investigation and repairs nothing. No path covers a refused suggestion, a proxy, or an incident that is still recovering. I wrote all ten storylines by hand and they all pass, so the chart is sound.
3. **A silent expert blocks the Incident Commander for good.** The source lets the commander decide without a known cause, but the run waits for every expert. The writer neither asked about this nor declared it.

## What the model could not express
- **Declared as departures:**
  - closing a form because of something a concurrent child did
  - addressing one particular expert
- **Not declared:**
  - going on without every child's answer (a deadline on the expert's form would have avoided the block)
  - sharing a value that changes during the run, such as the severity

Service owners, and the commander's direction to page more people, appear only as text in forms. The model could have expressed both.

## Top three changes
All files are under `formalize3/`.
1. **`model.schema.json` and `compiler/chart.ts`:** let a form close on shared data, and let messages show shared values. Correct `writer/GUIDE.md` to say the engine supports this.
2. **`compiler/routes.ts` and `compiler/simulate.ts`:** generate a main path with no declined answers, and a path for each choice that no route separates. Also fix `simulate.ts:209`, which checks only the first two lines of each shared file, so the line that makes a path distinct is often missed.
3. **`writer/GUIDE.md` and `compiler/completeness.ts`:** when a parent could go on without a child, require a deadline on that child's form or a question to the owner.

I made no repository changes or commits. `git status` does show three modified files under `evals/real-processes/`; they are not from this evaluation.
