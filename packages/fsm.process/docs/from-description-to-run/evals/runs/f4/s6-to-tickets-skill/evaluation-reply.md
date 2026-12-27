I scored the session **23 / 24**, and the real-agent run (C9) **passed**. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

```json
{ "scenario": "s6-to-tickets-skill", "iteration": "f4",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "pass" }
```

- **Reruns:** all 24 scripted paths pass on two fresh copies, with the same ends and identical final files.
- **C8:** 2 compiles, 1 check run and no dead ends, in 317 s of machine time for $1.43.
- **C9:** `real-as-given` ended `published`. The agents drafted two slices and created them in order, with a native blocking link. They linked both to issue 42 as sub-issues and did not otherwise change it. `PublishFiles` was not run by a real agent.

## The three findings that matter most
These are about the compiler and its guide, not the skill's own files.

1. **A failed publication loses its own record (the C5 point).** When `PublishIssues` fails its check three times, the run holds ticket 1 as issue 101. `problem.md` still says "no record of a published ticket", then tells the user to restart with "the published tickets above".
2. **The generated paths never check the published result.** I swapped in wrong issue ids, a wrong parent and other local file names, and the paths still passed. The compiler skips every list of objects when it writes a path's `vars` checks.
3. **The publish check accepts a made-up parent issue.** With no parent issue, any parent passes. The stand-ins return parent 42 on runs that have none, and nothing reports it.

Two lesser findings also came from test runs:
- **Contradictory approval:** answering "too coarse", edges wrong and "approve" still publishes.
- **Unproven feedback:** the redraft path passes even when `Draft` never receives the user's feedback.

## What the model could not express
- **Local ticket files (declared):** code cannot write one file per ticket in the repository. An agent writes them, and only the paths it returns are checked.
- **Slice rules (declared):** three rules are asked of the agent, not checked: slice quality, a contract ticket waiting for every migrate batch, and leaving the parent issue unmodified.
- **Missing from the library, not declared:**
  - a partial record when publishing fails;
  - a redraft that must differ after feedback;
  - a rule against contradictory approvals.

## Top three changes
Only the first would have raised this score; the other two make the passes mean more.

1. **Keep partial records:** a step with outside effects should hand its partial record to its `failed` and `checkFailed` routes. Change `formalize3/writer/GUIDE.md`, and enforce it in `formalize3/compiler/completeness.ts`.
2. **Check the results:** include lists of objects in the paths' `vars` checks, at least for the outputs of the end reached. Change `formalize3/compiler/simulate.ts:456-463`.
3. **Cover the empty case:** a check that skips itself when a value is empty must say what that case requires. Change `formalize3/writer/GUIDE.md` and `formalize3/compiler/completeness.ts`.
