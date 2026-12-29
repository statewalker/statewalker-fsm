The library scores **17 out of 24**. It works better than its own tests show: none of its generated paths reaches "work done". I wrote eight paths of my own to that end, and all eight pass. I added `evaluation.md` and `evaluation.json` to the work folder, made no repository edits and made no commits.

```json
{"C1":3,"C2":0,"C3":2,"C4":3,"C5":2,"C6":3,"C7":2,"C8":2,"total":17,"C9":"n/a"}
```

- **C2 is 0:** the 8 shipped paths cover 3 of the 7 expected ends and at most 4 of the 10 minimum paths.
- **C9 does not apply:** no state uses an agent, so there are no tiers or efforts to judge and no prompt to quote.
- **C7 is 2:** ends and child counts match on every rerun, but the entries in one facts file can come in a different order.
- **C8 is 2:** there were 3 compiles, 3 checks and one logged dead end, in 2077 s of machine time at $11.06.

**How the paths ran:** on the delivered folder, `check.sh` stops at 34 rule findings and runs no path. With that layer off, the first six paths hit the 300 s limit, because every end waits a real day; I stopped that run there. All 8 pass on both copies once the compiler's own `short.ts` shortens those waits. I first ran the two copies side by side, then again one after the other as you asked.

## Findings that matter most for the skill
1. **False alarms block the check:** `cases.mjs` reports states that wait for a shared fact as `GAP`, and forms meant to be asked again as `DECLINE`. `check.sh` then runs no path.
2. **Long waits can't be tested:** `check.sh` needs a way to shorten named waits or use a manual clock.
3. **Paths check almost nothing:** all six `givenUp` paths are reported `AMBIGUOUS`, because each file holds only its answers and expected end. The fix is in the compiler (change 2 below).

There are no `FRICTION:` lines to quote, since no session followed the skill.

## What the model could not express
- **Declared:** at most two neighbours per run. This is not enforced: with three, the run finishes but two neighbours share one desk.
- **Not declared:**
  - The 14 days' notice before entering the neighbour's property is only a message. In my test the work finished right after the notice.
  - There is no route for a neighbour who refuses access.
  - The neighbour's payment for additional works is not a step.
- **By assumption:** a counter notice cannot follow a consent, though the source allows one within a month.

## Top three compiler changes
1. **`compiler/explore.ts` (line 487), with `compiler/short.ts`:** keep test walks that needed the clock, and report any end that has no path. This would raise C2 most.
2. **`compiler/explore.ts`, where paths are written:** give each path checks on its facts and child routes, which would end the `AMBIGUOUS` lines.
3. **`writer/GUIDE.md`, with `compiler/completeness.ts`:** model a period after a notice as a wait, and flag facts that nothing reads. This would raise C3.
