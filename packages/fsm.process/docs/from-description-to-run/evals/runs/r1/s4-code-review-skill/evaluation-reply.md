The Formalize3 run scores **21 / 24**, and the real-agent run (C9) passes. `RESULT.md` marks the library "unverified" because one of its 31 generated paths fails. The fault there is in the generated test data, not in the process.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 3 | 3 | 2 | 2 | 3 | 3 | 2 | **21** | **pass** |

- **C2:** every end and loop in `expectations.md` has a passing path. The failing one, `read-spec-stopped`, is an extra path, so `check.sh` still exits 1.
- **C7:** both copies gave the same verdicts, child counts and final files on all 31 paths.
- **C8:** there were 4 compiles, 3 checks and 2 fix calls, costing $1.94 and 432 s of machine time without the expert's wait.
- **C9:** all five agent calls were accepted first time, and the review findings are correct for the test repository. `ReadSpec` was not on that path.

## The three findings that matter most
1. **Misnumbered test data (high):** when a loop repeats and an agent is called several times per round, the second round's stand-in answers get the wrong numbers. This is the failing path. It passed on a copy once I renumbered the answers and removed that path's outdated expected inputs. The writer can't fix this from the model.
2. **Lost reason (medium):** a reviewer that can't review says why (for example "not a git repository"), but the report only says no report was obtained.
3. **Untested start parameters (medium):** no path runs without an issue tracker or with a spec path given. I tried the no-tracker case by hand and it works.

## What the model could not express
`RESULT.md` lists no departures, and I found nothing the source asks for that is missing. There are three limits:
- **Sibling reviews:** a failure outside the agent states still cancels the other review, although the owner asked for it to finish. Agent failures are handled correctly.
- **Reasons from children:** a child's end carries no reason to its parent unless the writer adds that step.
- **Uncommitted changes:** they are not reviewed. This is recorded as an assumption and follows the source's own diff command.

## Top three changes to Formalize3
1. **`compiler/routes.ts`, line 851:** number the second round after all the calls of the first, instead of adding 1. This should clear the only failing path.
2. **`writer/GUIDE.md`, with a check in `compiler/completeness.ts`:** require a child that ends without a result to pass its reason to the parent. This would raise C4.
3. **`compiler/docs.ts`, line 148:** list each phase's outcome in the "Goals" section of `MAPPING.md`, and which steps produce it. Only the two processes are listed today. This would raise C5.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
