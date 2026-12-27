I scored this session **20 / 24**, and C9 passes. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | 2 | 3 | 2 | 3 | 2 | 3 | 3 | **20** | pass |

- **Scripted runs:** all 18 paths pass on both fresh copies, with the same ends, routes and files.
- **Real agent:** the session's own path ended `published`, but it only runs `Draft` and `PublishIssues`. I added a second real-agent path covering the other three agent states and one quiz change. It also ended `published`, and the requested change reached the next draft.
- **Blocking cycle:** no path covers it. My two probes show that a cyclic draft is sent back, and that three in a row end in `checkFailed`.

## The three findings that matter most
1. **Issues can be created twice.** If the check sends `PublishIssues` back, the next call is not told which issues already exist, nor to look for them. I confirmed this in the prompt of a sent-back call.
2. **The chart is flat.** The writer modelled a draft-and-quiz phase, but the compiler dissolved it. Every agent is therefore told only about the root process.
3. **Test paths miss the rules that matter.** Sent-back answers are always empty, so no path shows a check rejecting a wrong draft. The quiz loop path returns the same tickets three times.

## What the model could not express
- **Departures:** there is only one, and it just contests two false validator warnings. Those warnings come from an engine bug at `packages/fsm.process/src/definitions/scopes.ts:458`, and they cost C1 its third point.
- **Unrecorded limit:** rules only see the agent's own record of what it published. They cannot check that the ticket files exist in the repository.
- **Lost in compiling:** the model says the `codebaseDown` end returns `tickets`, but the compiled chart does not declare it as an output.

## Top three changes to the compiler, schema or guide
All paths are under `formalize3/`.

| Change | File | Raises |
| --- | --- | --- |
| Give a sent-back step that acts on an outside system its earlier record, and tell it to create only what is missing | `compiler/artifacts.ts`, `compiler/chart.ts` | C6 |
| Keep phases that contain a person's loop, and compile each end's `outputs` into the root | `compiler/chart.ts` (`prunePhases` and the root outputs) | C4 |
| Add a counter-example for each `check`, and play it as the sent-back answer | `model.schema.json`, `writer/GUIDE.md`, `compiler/artifacts.ts` (`malformedRow`) | C2 |

`scripts/cases.mjs` in the skill changed while I was working. That edit isn't mine, and my results use the copy I froze at the start.
