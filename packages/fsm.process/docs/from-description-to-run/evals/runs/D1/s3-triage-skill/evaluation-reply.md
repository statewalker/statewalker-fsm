**D1 / s3-triage-skill scores 16 / 24, and C9 fails.** The library validates and its 14 generated paths pass on both copies, but its main route is broken. Any triage the maintainer directs to something other than `wontfix` ends `failed` when `Settle` opens, right after `Verify`.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 1 | 2 | 2 | 2 | 1 | 3 | 2 | 16 | fail |

**C9:** the generated real-agent path has no `request`, so the run takes the default ("Show me anything that needs my attention"). It then waits at `Pick`, which has no scripted answer.

On copies, I set the request, patched the `Settle` message, made the tracker fake keep state and corrected a checker bug. A real-agent run then went from `Verify` through to `readyForAgent` and posted a good brief. The design works; the generated library doesn't yet.

## Three findings that matter most
1. **Reading an absent file raises an error.** The writer's guide says it gives `""`.
   - This stops `Settle` from opening on its first visit.
   - It also makes a move to `ready-for-agent` without a brief end `checkFailed` with a real agent, even though the labels were applied.
2. **The compiler silently drops every path after the 14th.** This model yields 27, and 4 of the 13 dropped paths fail on the `Settle` fault. 11 of 39 leaves never run, including `Verify`, `Settle`, `Grill` and `DraftBrief`, yet `RESULT.md` says "Verified".
3. **The skill's own checks miss this and cut off slow agents.**
   - `scripts/cases.mjs` never evaluates form messages, so it printed `cases: ok`.
   - `scripts/trace.mjs` ignores jobs marked `started`, so it stopped a real `Verify` call as "waits on nothing".

## What the model could not express
- **Recorded as departures, both fair:** waiting inside the run for the reporter's reply, and the maintainer overriding at any time.
- **Not recorded:**
  - A tracker fake that remembers edits, so agents can't confirm their own label changes.
  - Proof of which labels were really applied; the rule accepts any two.
  - The "grilling" and "domain-modeling" skills the source calls. The real agent found them unavailable and carried on.

## Top three compiler changes
1. **Guard optional file reads:** `compiler/chart.ts`, and correct `writer/GUIDE.md:22`.
2. **Remove the 14-path cap, or report what it drops:** `compiler/routes.ts:204`.
3. **Make the real-agent path playable:** set `request` in `compiler/compile.ts:88-91`, and let fakes keep state in `compiler/artifacts.ts` and `model.schema.json`.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
