# Measures, fixed before any run

Written and committed before the first evaluated run. A later change is listed at the end with its reason.

**Sides.** *Flat*: one `claude -p` session with the skill installed as a project skill (`.claude/skills/<name>/`, all its files) and told to use it. *Machine*: the same skill modelled by Formalize3 and run with real agents. Both get the same request (`request.md`), the same folder of material, the same model (every tier of the machine pinned to it), the same built-in tools, a clean CLI configuration, no GitHub token, and the instruction to work offline. A question to a person goes to a fresh expert that sees only the request. Limit per run: 40 minutes and $4.

| | Measure | How |
| --- | --- | --- |
| M1 | **Closeness** to the real result, 0 to 1 | by code (`harness/score.mjs` and the case's `key.json`): the share of the case's checks that hold. No model judges it. |
| M2 | **Steps** of the skill done, partly done, skipped, out of order | a blind judge with the skill's fixed list (`<skill>/steps.json`), over the run's actions and texts in time order with names of states, skills and tools of the engine removed. Reported: steps done / applicable. |
| M3 | **Rules** of the skill broken | the same judge, the list's `rules`. |
| M4 | **Cost** | `total_cost_usd` of each call of the run (each call is a session of its own; a resumed one is counted once, at its last total). The expert's cost is apart. The modelling cost is apart too: it is paid once per skill. |
| M5 | **Time** | wall clock of the run less the expert's time. |
| M6 | **Spread** | one case per side run three times: lowest and highest of M1, M2, M4, M5. |

A run that ends without the asked files scores 0 on the checks it cannot meet; it is not repeated, unless the harness itself failed (said so in the case's table).

**What decides.** *Better*: higher M1. *More reliable*: smaller spread in M1, more of M2, less of M3. *Cheaper*: lower M4. A difference smaller than the spread of M6 is called no difference.

**The judge** can sometimes guess the side from the shape of a transcript (several sessions against one). It is told neither that there are two sides nor what is compared.

## Changes

- **2026-12-28, before the first run was judged** (asked for by the session that started this one, after the human's idea that a step is one call unless its goal is hard to reach): **stages**. For every stage of a skill, on both sides: whether its goal was met, attempts, cost, time. On the machine side they are the engine's own records of each state. On the flat side one session has no stages, so the judge says for each step how often it was gone through and which items of the record it spans; its cost is the step's share of the record, an estimate, not a measurement.
- A third side, **on demand**, on at least one case: each stage is one call held to its acceptance criteria; after two failures that stage alone is opened into its detailed sub-process, with the same inputs, outputs and criteria and what the failed attempts left.
- **Before the first machine run was judged**: the engine records the tools an agent called and their inputs, not what they gave back. The judge therefore gets the calls without their results on every side; the first flat run, judged before with results, was judged again.
- **Isolation is also read from the records**: each run's record is searched for paths outside its own folder.
- **After d1 and d2 flat both scored 1.0 (nothing left to gain there)**: a harder debugging case, d3, asked for by the parent session and chosen by public history before any side ran it (`cases/d3-fixture-finalizer/key.json`, `chosen`). The runs of fp-check, statistical-analysis and d3 go before d2 on the machine side. The repeats on a debugging case measure the spread of cost and steps only.
- **Order under the budget, fixed when no run of fp-check or statistical-analysis had been scored**: modelling fp-check cost about twice the others. The machine side runs d3, s1, s2, v1 and v2 (one real finding, one false) first; v3 on the machine side only if money remains. The three repeats are on d2, the cheapest case. Then the on-demand side.
- **After flat s2, before any machine run of s2**: two checks of s2 are noted but no longer scored, the significance of the sequence effect at -50 and at +100 ms. Uncorrected p-values there lie just under .05; the skill asks for a correction, the paper made none, and the request did not say which to report. The key was at fault, not the run (0.969 became 1.0 by it).
- **After the flat runs of fp-check (v1 right, v2 and v3 wrong)**: order only. v2 comes first on the machine side, and the on-demand side runs v2 besides d2. s1 on the machine side comes last. No machine run of fp-check had been started.
- **After the first machine run of v2**: fp-check is scored on the verdict alone. The second check, that the report names the same verdict, found the words in "0 FALSE POSITIVES" and gave a wrong verdict half a point. No side's right verdict changes.
- **A second machine run of s2**: the first one ended after three calls at its first step (a note written in the wrong folder, see the faults of F) and scores 0 as fixed above. The second is there to see what the process does beyond that step. Both are reported; it does not replace the first.
- **s1 on the machine side dropped**: both machine runs of s2 ended at a check that looked for a note in another folder than the agent wrote it to; a run of s1 would most likely end the same way. Instead one diagnostic run of s2 (`machine-w1`) has one more sentence in its request, saying where such notes go. It tells whether this fault alone stood in the way, and is not a result of the machine side. v3 was not run on the machine side for want of budget.
