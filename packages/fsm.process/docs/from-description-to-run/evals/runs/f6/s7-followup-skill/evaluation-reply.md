The compiled library scores **19 / 24**, and the real-agent run (C9) **failed**. Everything was rerun on fresh copies with a frozen copy of the scripts.

```json
{ "scenario": "s7-followup-skill", "iteration": "f6",
  "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2 },
  "total": 19, "C9": "fail" }
```

- **C2:** 65 of the 78 scripted paths pass and 13 fail, the same on both copies. All five tests named in the expectations pass. I gave 2 because the 13 shipped failing and no path proves the routes for a failed child. Counting only the five named tests, it would be 3.
- **C9:** the run ended `waitingOnHuman` instead of `resolved`, after 11 min 18 s.
  - The real agents fixed, reviewed, merged and closed all three issues, and released `@acme/core@1.2.1`.
  - The `acme/app` release stopped because its lane got there before `acme/core` was released, so the agent did not merge.
  - Another run may end differently, since the result depends on which lane gets there first.

## The three findings that matter most
1. **Release order was dropped as "inexpressible".** `formalize3/writer/GUIDE.md:17` gives strict order between parallel children as an example of what the model cannot express. It can be expressed: work the lanes in parallel, then release layer by layer. Dropping it led to the C9 failure.
2. **The 13 failing paths come from a compiler defect, not the charts.** `formalize3/compiler/children.ts:321-333` predicts an empty reason after `checkFailed`, but the engine passes on the check's message. The writer could only contest these failures, and the run still ended `formalized`.
3. **Findings are reported as fixed before they are.** `Judge` fills `fixedFindings` with what still has to be fixed. After three failed passes, an open critical finding is listed under "Gate findings fixed", and a generated path requires that line.

## What the model could not express
- **Release order between layers:** recorded as a departure, but not a real limit. It is the only thing the source asks for that the library lacks.
- **Batches of about seven issues, and the gate running inside each lane:** both departures are sound, with reasons given.
- **Paths where a child fails:** the path generator cannot produce them.
- **The 13 `checkFailed` departures:** these are the compiler defect above, not something the source asks for.

## Top three changes to raise the score
1. **`formalize3/writer/GUIDE.md`:** teach parallel work followed by a loop over ordered groups (C3, C9).
2. **`formalize3/compiler/children.ts`:** carry the check's message into `checkFailed`. Also change `findings.ts` so that a failing path can no longer be contested (C2, C8).
3. **`formalize3/writer/GUIDE.md`, with a check in `formalize3/compiler/completeness.ts`:** a cell that says something was done is set by the step that did it (C5).

There is also an engine fault: when an agent submits an empty result and then a valid final answer, `packages/fsm.process/src/node/cli-agent/adapter.ts:323-327` keeps the empty one. In C9 this turned the agent's clear explanation into a failed step.

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository and made no commits.
