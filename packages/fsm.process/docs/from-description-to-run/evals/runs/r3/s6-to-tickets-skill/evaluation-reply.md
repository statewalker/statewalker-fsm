I scored this session **22 / 24**, and the real-agent run (C9) passed. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 3 | 3 | 2 | 2 | 3 | 3 | 3 | 22 | pass |

- **Reruns:** all 24 scripted paths pass on both fresh copies, with no `AMBIGUOUS` line. The traces are equal once times, run ids and folder names are normalised.
- **C9:** `real-as-given` ended `published`. The agent created three good tickets in dependency order, with labels, blocking edges and sub-issue links. `Explore` and `PublishFiles` were not run by a real agent.
- **My probes:** cycles, wrong wide refactors and unchanged redrafts are sent back. The user can ask for changes more than three times.

## Three findings that matter most
1. **The quiz form is not checked.** I replaced its message with one that shows no tickets, and all 24 paths still passed. `compiler/simulate.ts` (about line 315) looks only at text and number variables, and `tickets` is a list.
2. **Every real tracker is reached through `gh`.** The `tracker` parameter accepts `linear` and `other`, but the prompts always name GitHub's command, which is the fake's tool (`compiler/artifacts.ts:140`).
3. **Rules are tested by one counterexample per outcome.** Removing the whole wide-refactor rule, or the label rule, went unnoticed. Two checks are also too weak:
   - **Parent issue:** a wrong parent is accepted when there is no source issue.
   - **Notice:** "401 on 2026-02-03" counts as accounting for tickets 01 and 02.

## What the model could not express
- **Declared departures:** whether a slice is complete and small enough, and that the parent issue stays untouched. Both are only instructions.
- **Not declared:** how to reach a tracker other than `gh`, and whether the local ticket files really exist, since the run sees only the agent's record.
- **Missing from the source:** nothing else that I found.

## Top three changes that would have raised the score
1. **`formalize3/compiler/artifacts.ts`**, with `model.schema.json`: stop presenting the fake's command as the only way to the tracker (C4).
2. **`formalize3/compiler/model.ts:812-822`**: give the compiler-made end states a real fact, or drop them. They now say "The decision read what the step before found." (C5).
3. **`formalize3/compiler/completeness.ts`**: report agent failures that end the run without the notice the root outcome promises. This happens for `Explore` and `DraftTickets` (C5).

Findings 1 and 3 cost no points because the chart itself is right, but they limit how far the generated checks can be trusted.
