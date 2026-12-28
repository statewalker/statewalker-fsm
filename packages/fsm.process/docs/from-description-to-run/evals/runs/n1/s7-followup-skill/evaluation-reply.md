**Total 20/24, C9 fail.** The process is sound and nearly complete. What pulls it down is mostly the test material around it. I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2 }, "total": 20, "C9": "fail" }
```

**Reruns (C2, C7):**
- **Copy a:** all 78 paths passed.
- **Copy b:** 67 passed on the first pass. The other 11 were stopped as "waits on nothing" while the machine was loaded, and all 11 passed when rerun by name.
- **Comparison:** after that rerun, all 78 traces are identical between the copies. I scored C7 on that basis.

**C9:** the real-agent path `real-label-marked` never ended. After about 11 minutes it was waiting on the branch-name question, which the path file doesn't answer, so I stopped it. No real agent ran the merge, release or hand-off steps.
- **Branch name:** the source says "the session branch", but no parameter names it, so the agent chose its own. The fake `gh` only knows `claude/followup` and returned an empty head commit, so both gates held.
- **Dependency:** the fake issue lib#12 doesn't say it builds on lib#11, though the stand-ins assume it does. So the lane asked for another branch.

## Three findings that matter most
1. **The fake doesn't cover what the prompts ask for.** It has no `gh issue create`, and it fixes a branch name that no parameter supplies. This is the main cause of the C9 failure.
2. **The source's only question to the human is untested.** No generated path reaches the branch-name question or the failed-lane route. I ran three probe paths on the branch question and it works; I did not run the failed-lane route.
3. **The checker stops live runs on a loaded machine.** In the original session, both Fix rounds went on these false findings. They added 12 rows to "Departures" that aren't departures, and the driver ended "unverified".

Smaller points:
- **Waiting list:** it points to the verdict instead of giving the exact steps.
- **Judge:** it can pass findings marked "to file" without any issue being filed.
- **Tiers:** eleven agent states run at normal/high only because that is the role's default. `Release/Merge` is normal/high, while `Lane/Land` does the same kind of merge at small/low.

## What the model could not express
- **Branch question:** a lane can't see when the other lanes finish, so the question has a four-hour limit instead.
- **Owner's documents:** stricter rules in them apply inside a step, not in the chart.
- **Batches:** lanes aren't split into batches of seven, with a sound reason given.
- **Child failures:** they are routed, but no generated path exercises them.

I found nothing else the source asks for that the library lacks.

## Top three compiler changes
All three files are in `formalize3/compiler/`.
1. **`completeness.ts`** (and `writer/GUIDE.md`): check each fake against the prompts, for missing write commands and for fixed names that no parameter supplies.
2. **`routes.ts`:** vary the examples until every form is reached, and give the real-agent path answers and checks beyond its end.
3. **`completeness.ts`, `tier-by-role`:** apply the check to effort and to `normal` roles, not only to `big`.
