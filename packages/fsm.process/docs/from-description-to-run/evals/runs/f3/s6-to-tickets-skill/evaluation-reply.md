**s6-to-tickets-skill, f3 (Formalize3): 22 / 24, C9 pass.** I reran everything on fresh copies, and all 28 scripted paths passed twice with the same results. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "pass" }
```

- **C4 (2):** the local publish end rests only on the agent's word; no file is ever checked.
- **C5 (2):** `Gather` declares the event `sourceNotFound` twice, with two different meanings.
- **C8 (3):** 2 compiles, 1 check, 302 s of machine time, $1.384.
- **C9:** the real run went from `Gather` to `CreateIssues`, each agent accepted on its first call. It created three issues in order, with two native blocking links, and only added sub-issues to parent #12. That path takes the issue-tracker branch, so `WriteTickets` was not run by a real agent.

## The three findings that matter most
1. **The feedback-loop paths prove nothing about feedback.** I removed the feedback from the quiz message and from `Draft`'s inputs, and both paths still passed. Their check looks for "change", which matches the ticket text "A Buyer changes the gift note".
2. **Local publishing passes with no files written.** After the `published` path, the project has no `.scratch/` folder, and no path looks for one.
3. **The one declared departure is wrong.** The model says it cannot check that a contract ticket is blocked by every migrate batch. A rule I added to a copy does check it, and the other `Draft` cases still pass.

## What the model could not express
None of these gaps is declared as a departure:
- **One file per ticket, written by code:** a `write` step has a fixed list of files, so an agent copies data the run already holds.
- **Two outcomes leading to one end:** they become the same event, so "tracker did not answer" and "no such reference" can't be told apart.
- **The reason for the last refusal:** `stopped.md` gives only a general sentence, so a repeated blocking cycle is not named.
- **The `integrate` rule (expressible, but too weak):** it accepts any blocker, not only the batches.

## Top three changes
Paths are under `formalize3/`.
1. **`compiler/simulate.ts`:** check only the variables a form's message reads, and check multi-line values line by line. In `compiler/artifacts.ts`, make the stand-in's redraft differ from the first draft. This makes the loop paths mean something, though it would not raise the score by itself.
2. **`model.schema.json` and `compiler/chart.ts`:** add `forEach` to a write step, and let paths check files outside the run. This would raise C4.
3. **`compiler/model.ts` (`normalizeEvents`):** merge outcomes that lead to the same end, or report them to the writer. This would raise C5.
