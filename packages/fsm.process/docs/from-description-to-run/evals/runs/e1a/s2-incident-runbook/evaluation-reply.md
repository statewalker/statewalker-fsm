I scored this session **22 out of 24, and C9 passes**. I reran everything on fresh copies, and `evaluation.md` and `evaluation.json` are in the work folder. I changed nothing else in the repository and made no commits.

```json
{ "scenario": "s2-incident-runbook", "iteration": "e1a",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 22, "C9": "pass" }
```

- **Paths (C2):** 26 of 29 pass on the library as delivered. The other three wait on the real 15-minute timers, so `check.sh` prints `NOT ENDED` for them and exits 1. They pass in copies with shortened timers, which `RESULT.md` explains and the expectations credit.
- **Reproducible (C7):** the two copies gave the same verdicts, instance counts and file hashes.
- **Real agent (C9):** `real-as-given` ended `resolved`, with both agent answers accepted on the first call. That path never takes the rediagnose loop, so the loop was not tried with a real agent.

## Three findings that matter most
1. **`postmortem.md` never reaches the root's outputs (C4).** The end `resolved` doesn't declare it, and no check notices. Declaring it there is refused, because SEV3 has no postmortem. Marking the cell `result: true` works, but the guide doesn't mention that for this case.
2. **People see text written for the agent (C5).** When the assistant's check is spent, the engineer's form reads "The assistant gave no postmortem (Return event resolved with postmortem.md with ## Alert…)".
3. **Events leading to an end lose their meaning (C5).** `drafted`, `noPostmortem` and `postmortemRecorded` are all sent as `resolved`, so the agent is told to return `resolved` for having drafted a document.

## What the model could not express
- **Declared departure:** the later forms can't go only to the engineer who acknowledged. They go to both engineer roles, and the message names the right one.
- **Not declared:** an end output that exists on only some routes, as in finding 1.
- **Not in the library:** sending the page or notifying the manager. The form itself is the page, and the manager only gets `escalation.md`. Both are recorded as assumptions, and the source names no tool for either.

## Top three changes
All files are under `formalize3/`.

| Change | File | Would raise |
| --- | --- | --- |
| Allow optional end outputs (`postmortem.md?`), and report a phase's file that no end gives | `compiler/completeness.ts`, plus `model.schema.json`, `compiler/model.ts` and `writer/GUIDE.md` | C4 |
| Keep a step's own event name instead of renaming it to the end | `compiler/model.ts` | C5 |
| Tell people why the assistant stopped in words meant for them, and correct the page steps' outcome, which is false when the deadline passes | `compiler/chart.ts`, plus the `stops` example in `writer/GUIDE.md` | C5 |
