**Total: 20/24. C9 passes.** All 16 generated paths pass on both fresh copies, but probe paths I added exposed one serious defect.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 |
|---|---|---|---|---|---|---|---|
| 3 | 3 | 2 | 2 | 2 | 3 | 3 | 2 |

**C9:** the `real-reviewed` path ended `reviewed` in 44 s, with five real agents each passing on its first call. Both reports are under 400 words, and their finding counts match the summary line.

## The three findings that matter most
1. **One failed review discards the other (high).**
   - **What happens:** if either review's agent fails, the other is cancelled, its finished report is lost and the run ends `noReport`. I reproduced this for each axis. The owner's answer was to keep the other report.
   - **Cause:** the compiler says it sends the child's own end, `notCompleted`, but neither chart contains it.
2. **The compiler saw this and hid it (high).** It dropped the path that showed the defect as "not realizable" and reported only missing coverage. The writer then contested that finding, and the run finished as `formalized`.
3. **Fixed text inside conditional expressions is never checked (medium).** I replaced "no spec available" and "review did not complete" in the chart, and the three paths that should catch it still passed.

## What the model could not express
- **Declared:** `failure.md` names the failed step but cannot give the agent's own error, because expressions cannot read it.
- **Declared, but wrongly explained:** `noReport` is said to be impossible to generate as a path. A path where both reviews fail reaches it.
- **Not declared:** ending a child on its own end when its agent fails. The schema accepts this, but the compiler does not build it.
- **Missing from the library:** nothing else the source asks for.

## Top three changes
All three are under `formalize3/`.

| Change | File | Would raise |
|---|---|---|
| Add a real step that sends the child's own end when an agent fails, instead of a rename that has no effect | `compiler/model.ts` (`normalizeEvents`) | C3, C4, C5 |
| Report a path dropped after a child failure as a behaviour fault, and generate the failing-child paths | `compiler/simulate.ts`, `compiler/routes.ts` | C4, C8 |
| Describe each system failure event as one fact, and run that lint while the model is being written | `writer/GUIDE.md` and the kit's `check.mjs` | C5 |

The compiler was being changed and committed while I worked. The lines I cite are still there in the latest commit (`6b87a5b7`), but I did not recompile the model with it.

I wrote `evaluation.md` and `evaluation.json` to the work folder. I changed nothing else in the repository and made no commits.
