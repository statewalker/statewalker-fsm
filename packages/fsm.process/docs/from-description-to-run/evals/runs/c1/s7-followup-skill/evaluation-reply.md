The library scores **21 out of 24**, and **C9 fails**: the real-agent run ended `waitingOnHuman` where `resolved` was expected. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

```json
{ "C1": 3, "C2": 2, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 2 }
```

- **Scripted paths:** all 70 pass on both fresh copies, with identical results. This needed `CHECK_LAYERS=0`, because the plain `check.sh` stops at a rule finding and runs no paths.
- **C9:** the run took 24 minutes and made 33 agent calls, covering 15 of the 24 agent states.
  - Two lanes ran at once, and all three issues passed the gate and were merged.
  - The judge then held both version pull requests, because the fake issues never say which unit `expiresAt` uses. That was a sound call on the facts it had, not a routing fault.
  - No real agent has tried the publish steps.

## Findings that matter most
1. **No scripted path has two lanes.** The model has a correct two-repository example, but the compiler dropped its path. The real run took that route and it worked.
2. **The library fails the skill's own checker.** `RULE NO CASE … fixedAgain` is a false alarm, because the generated `cases.json` has no start parameters. Adding them to a scratch copy cleared it.
3. **A handoff can contradict the end.** All 17 `resolved` paths that check the report's text require it to show issues waiting on the human. The `drafted` check allows this.

## What the model could not express
- **Declared departures:**
  - Each issue gets its own agent call instead of batches of about seven.
  - Only releases wait for lower layers; issue merges do not.
  - Repositories are prepared inside their lanes.
  - The rules on ports, processes and scratch clones are only in the briefs, and nothing checks them.
- **Not declared:** all lanes finish before any release starts. A change that needs a lower-layer version from the same run therefore always waits on the human. The writer says so in `LOG.md`, but it isn't listed as a departure.
- **Missing from the library's fakes:**
  - The fake `gh` has no `issue create` (19 failed calls), so four out-of-scope issues were left for the human to file.
  - The fake `npm` hides the real one, so `npm test` fails.

## Top three changes
All three are in `formalize3/`.
1. **`compiler/routes.ts`, with `compiler/compile.ts:375-411`:** when a replayed decision sends a different event than planned, rebuild the route from there instead of dropping the path. This would raise C2.
2. **`compiler/compile.ts:561-652`:** write `_params` for every process into `cases.json`, so the delivered folder passes the plain `check.sh`.
3. **`writer/GUIDE.md`:** this would raise C5 and give C9 a fair chance.
   - Check a document that reports a state in both directions.
   - Have fake issues on the real path state every fact their fix needs.
   - Give every effect a brief asks for a fake response.
