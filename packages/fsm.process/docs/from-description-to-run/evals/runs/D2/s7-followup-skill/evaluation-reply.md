I scored this run **17 / 24**, and the real-agent run (C9) **failed**. `evaluation.md` and `evaluation.json` are in the work folder, and I changed nothing else in the repository.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 0 | 2 | 1 | 2 | 3 | 3 | 3 | **17** | **fail** |

- **Checks rerun:** both fresh copies validate and build cleanly. All 13 generated paths pass and give identical results.
- **C2 is 0:** those paths cover about 3 of the 10 expected cases. I added nine paths of my own on a scratch copy, and eight ended as expected. The chart is therefore much better than its tests.
- **C9:** the run was expected to end `resolved` but ended `failed` at `PostCheckpoint`. The main cause is the fakes: the repository has no git remote, and the fake `gh` contradicts itself. The agents noticed, refused to merge, and could not confirm that the checkpoint comment was posted.
- **My first C9 attempt doesn't count:** `check.sh` stopped it while an agent was still working. `trace.mjs:282` does not treat `started` jobs as active. I reran it with that line corrected on a scratch copy.

## Three findings that matter most
1. **No generated path enters any branch of a child process.** The compiler builds child paths from the shortest success route, which here starts no lanes. None of the five tests the scenario requires was generated, yet `RESULT.md` says "Verified".
2. **Child failures are misreported or lose work.**
   - A gate that fails its own check is recorded as "open, waiting on human", though nobody posted a comment.
   - One crashed lane ends the whole run, and the other lane's results are lost.
3. **The model misses "waiting on human" where it matters.**
   - A lane's work step can only report success. In the real run it handed back a pull request marked "DO NOT MERGE".
   - If the checkpoint agent leaves out a held pull request, the run ends `resolved` and tells the human nothing is blocked.

## What the model could not express
- **Recorded as departures:**
  - Lower layers are not made to merge before higher ones across parallel lanes.
  - The review limit is fixed rather than read from `merging.md`.
  - `add_repo` is only prompt text.
  - Lanes are not split into batches, which is acceptable here.
- **Not recorded:**
  - A child's failed check cannot be told apart from its business result.
  - The fakes cannot respond to what the agent actually did.

## Top three changes (in `alternatives/D-compiler/`)
1. **`compiler/artifacts.ts`:** build child and grandchild paths from a route that starts lanes, with several lanes and issues. A small trial on a copy gave 16 paths instead of 13, and the three new ones pass. It did not add the five required tests, so the rest of the change is needed too.
2. **`model.schema.json`, with `compiler/model.ts` and `compiler/chart.ts`:** separate a child's failed check from its business results, and require a route for a failing item.
3. **`writer/GUIDE.md`:**
   - Give each agent step the blocked outcome the source names.
   - Check any value that decides an end against the data it summarises.
   - Set tiers per step; four steps here are set too high.
