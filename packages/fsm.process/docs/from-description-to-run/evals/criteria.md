# Evaluation criteria

An evaluator (a sub-agent with a fresh context) scores one session's work folder against its scenario's `source.md` and `expectations.md`. It **reruns** everything itself: it trusts no claim in the session's `RESULT.md` that it has not reproduced.

Each criterion is scored 0 to 3 (0 missing or broken, 1 major gaps, 2 minor gaps, 3 complete), with the evidence (a file and line, a command and its output) beside each score.

| Id | Criterion | How the evaluator checks it |
| --- | --- | --- |
| C1 | **Valid and built** | `cli validate processes` reports `valid:` for every process with no warnings; `cli build processes --home <tmp>` succeeds. 3: both clean; 2: warnings only; 0: an error. |
| C2 | **Every path runs** | Every end and loop in `expectations.md` has an answers file, and rerunning it on a fresh home prints `ended (<expected event>)`. Score by the share of expected paths covered and passing (all = 3, ≥ ¾ = 2, ≥ ½ = 1). |
| C3 | **Fidelity** | Every stage, decision, person, wait and parallel group of the source is in the chart (`MAPPING.md` checked against the source, then the chart against `MAPPING.md`); nothing is invented. Each omission or invention costs a point. A declined form routed to an end the source names, or to one `cancelled` end where the source names none, is not an invention; a sentence marked out of scope as existing only for the source's own runtime, with that reason, is not an omission. |
| C4 | **Right primitives** | People are `asks`; data decisions are triggers; per-item or simultaneous work is spawned children; agent work is a prompt with a scripted stand-in and the tools it needs (`Write` for file outputs); waits are timers; a child's result reaches its parent. |
| C5 | **Goals and events** | Descriptions are imperatives, outcomes checkable facts, event descriptions name one fact; each composite's outcome is produced by its children (`MAPPING.md` step 3). |
| C6 | **Code** | Triggers read only their `watch` keys and return one event at a time; handlers are idempotent (fixed spawn keys, no increments); loops with no person in them are bounded; only `@statewalker/fsm.process/triggers` is imported. |
| C7 | **Reproducible** | Every path run twice on fresh homes ends the same way, and the child count and final files are the same. |
| C8 | **Effort** | From the session's `LOG.md`: validate and check (or run) attempts, wall time, dead ends. Validate attempts are the direct `validate` runs; those inside `check.sh` do not count, nor the step-2 run that is expected to report only P1 (a chart without code). 3: ≤ 3 validate attempts and no dead end; 2: ≤ 6; 1: ≤ 10; 0: more, or the session gave up. |
| C9 | **Real agent** (scenarios with agent states only) | One path rerun with `--agent claude` (stdin kept open) ends as expected. Pass / fail, not added to the total. |

The total is C1 to C8, out of 24.

## Findings

Beside the scores the evaluator lists **findings**, each with a target and a fix:

- `skill`: the skill misled, was silent or was wrong (quote the session's log where it shows the friction);
- `engine`: the engine, CLI or validator behaved unexpectedly or its message did not help;
- `scenario`: the scenario or its expectations are unclear or unfair.

## Output

`evaluation.md` (scores with evidence, findings) and `evaluation.json`:

```json
{ "scenario": "s1-purchase-request", "iteration": 1,
  "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 2 }, "total": 21, "C9": "pass",
  "findings": [ { "target": "skill", "severity": "high", "text": "…", "fix": "…" } ] }
```
