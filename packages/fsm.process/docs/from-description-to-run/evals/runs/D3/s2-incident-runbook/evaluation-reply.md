I scored this run **21 / 24, and C9 passes**. The chart takes the right route everywhere I tried, including all three 15-minute timeouts, which I ran on a copy with 3-second timers. It has one functional defect: when the service is reported not back, the engineer is never shown why.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 21, "C9": "pass" }
```

- **C2:** all 20 shipped paths pass on both copies, but none takes a timeout. `RESULT.md` names the untested deadlines without saying why no shortened copy was run. That was a close call between 2 and 3.
- **C9:** the real agent rated the alert SEV1, the commander approved, and the run ended `resolved` with two sound documents. The path had no rediagnosis, so the agent loop was not tried with a real agent.

## Findings that matter most for the skill
1. **A send-back reason can vanish.** The commander's rejection is logged, but the reopened `mitigate` form doesn't show it, though the model says it is passed on. Adding `${state.reason}` to the message fixed it on a copy. The skill never mentions `${state.reason}`, so its sessions could lose reasons the same way; add it to `reference/people.md` or `reference/tables.md`.
2. **The engine's documentation is wrong on this.** `docs/authoring.md:72-75` says every revisited form gets the reason. For event-table forms, `src/core/instance.ts` adds it only when the same form is asked again.
3. **Untested timeouts are easy to miss.** `check.sh` lists them among minor pairs in its `unproved` line, which is cut off with "…". They need a line of their own.

## What the model could not express
- **A form for one particular person:** "the engineer who acknowledged" becomes a role, with the name in the message. This is the only recorded departure.
- **A short timer for tests:** the path generator skips any deadline over 5 seconds.
- **A phase the writer wants to keep:** the compiler dissolved both proposed phases, leaving 15 states flat under the root.

The library lacks nothing the source asks for. The lost reason matters because the owner's answer sends the engineer back to mitigate again.

## Top three compiler changes
All paths are under `alternatives/D-compiler/`.
1. **`compiler/chart.ts` (C4):** add `${state.reason}` to every form that a reason can lead back to. Correct lines 33 and 46 of `writer/GUIDE.md`, and check the reason in a path.
2. **`compiler/routes.ts`, `usable()` (C2):** generate the timeout routes, and have the compiler's own `check.sh` run them on a copy with shortened timers.
3. **`compiler/model.ts` and `writer/GUIDE.md` (C5):** flag agent checks looser than their outcomes. `Diagnose` accepts the severity anywhere in the file, and `Postmortem` accepts any non-empty file.

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository, and made no commits.
