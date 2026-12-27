I scored this session **19 / 24, and C9 fails**. All 30 generated paths pass on two fresh copies with identical results, but they never test the gate's loop or an actual release.

```json
{ "scores": { "C1": 3, "C2": 1, "C3": 3, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }, "total": 19, "C9": "fail" }
```

**C9:** the real-agent run could not end `resolved`, so I stopped it once that was certain. The fakes caused this, not the agents:
- **Shared repository:** both lanes' checkouts sit in one git repository and use the same branch, so the server lane set issues aside.
- **Stale pull request:** the fake `gh` always reports the same head commit, never the one the agent pushed. The cache lane got stuck and waited on a form the path has no answer for.

## The three findings that matter most
1. **Key behaviours have no path.** Nothing covers a critical finding that is fixed and re-verified, the three-pass limit, or a brand-new package. My own probe paths show the chart does route all three correctly.
2. **The last gate pass is lost.** When the three passes run out, the record handed back holds only the first two. The judgment that stopped the pull request is missing.
3. **A critical finding can be merged.** The check on `Judge` accepts "merge" with an unfixed critical finding. My probe merged one and the run ended `resolved`.

## What the model could not express
- **Declared departures:**
  - Lanes run at the same time, so a higher layer may release before a lower one.
  - Batches are only numbers on the issues.
  - The gate runs inside each lane, not in the parent.
- **Missing from the library or compiler:**
  - a parent that can act on a child's handback while the child is still running
  - ordering between parallel children
  - fakes with several repositories that reflect what agents push

## Top three changes to Formalize3
1. **`compiler/artifacts.ts`, with `children.ts`:** generate path targets for nested children, not only those the root starts. This would raise C2.
2. **`compiler/chart.ts`, with `writer/GUIDE.md`:** keep the last round's data when a loop's limit is reached. This would raise C4 and C6.
3. **`model.schema.json` and `compiler/artifacts.ts`:** give each fake repository its own git repository, and make the fake `gh` report the pushed commit. This removes the cause of the C9 failure, which the f1 and f2 evaluations also reported.

I wrote `evaluation.md` and `evaluation.json` into the work folder, with seven findings and the probe results. `LOG.md` has no `FRICTION:` lines, so there were none to quote. I changed nothing else in the repository and made no commits.
