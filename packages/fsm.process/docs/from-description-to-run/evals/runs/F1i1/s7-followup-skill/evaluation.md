# F1i1 / s7-followup-skill: not evaluated, the run failed

The run ended `failed` after 2 minutes, at the root's Rough stage: `declared outputs did not change: event`
(`logs/formalize-history.txt`, step 4). Rough's agent wrote `rough.json` and `logs/skeleton/summary.txt`
(`skeleton: ok`), but it returned no `event` output. F1's chart declared `event` as a required output, so the
engine's output check failed the run. There is no library, so no fresh evaluator was run. The scores below are 0
by the rubric (C1: nothing validates).

**Cause:** F1's chart (`src/build.mjs`). Every agent output was required, so one missing claim failed the whole
run, against the brief's "never lose work". **Fix (in F1i2):** every agent output is optional
(`agentOutputsOptional`), and the stage's trigger checks it (revise, bounded).
