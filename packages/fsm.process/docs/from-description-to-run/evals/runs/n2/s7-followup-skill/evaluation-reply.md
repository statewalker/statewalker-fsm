**Total: 18 / 24. C9: fail.** I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 1 }, "total": 18, "C9": "fail" }
```

- **Scripted paths:** 82 of 83 pass under the stock `check.sh`, with the same results on two fresh copies. The other waits on a real 15-minute deadline, so it is `NOT ENDED` there. It passes on both copies with the timers shortened by Formalize3's own `short.ts`.
- **C9:** the path expects `resolved`. The real agents sent the first issue to waiting on human, which rules that end out, so I stopped the run early. Merge, release and hand-off are therefore unproven with real agents.
- **C8:** 7 compiles, 5 checks, 2618 s of machine time and $11.42.

## The three findings that matter most
1. **A failed lane cancels the others.** The owner's answer was to let them finish. I made one of two lanes fail, and the healthy one showed `cancelled` in the middle of its second pull request. Agent failures inside a lane are routed, so this needs a code or engine error.
2. **Ordinary combinations have no path.**
   - No path has a root ticket with something waiting, so the `ready-for-human` label is never tested.
   - No path has two lanes that both work an issue.
   - No path has a failing child.

   By hand, the first two work; the third shows finding 1.
3. **The fake GitHub ignores the branch the agent chose.** It ties pull request #51 to `followup/session`, but the real agent used another name, so the head came back empty. The reviewer rightly rated that high and the fix step could not repair it. This is the main cause of the C9 failure; the chart routed correctly.

## What the model could not express
- **Letting the other children finish after one fails.** The departure leaves this to "the engine's join", which does not do it.
- **Noticing a first publish or npm trust setting done during the run.** The source does not require it.
- **Releasing a repository as soon as its own lane is done.** Releases wait for all lanes, which is harmless.
- **Keeping the branch-name question open until everything else is finished.** It is approximated by asking again every 15 minutes, so a lane can give up too early.

Two faults are the model's own, not limits of the library:
- After two blocked branches, the human can name the first one again, and it is restarted over its open pull request. The source forbids this.
- A run started from a list of references never gets a handoff note.

## Top three changes
All files are under `formalize3/`.

1. **Let a spawn wait for the other children before reporting a failure:** `compiler/chart.ts` and `model.schema.json`. Until then, `compiler/completeness.ts` and `writer/GUIDE.md` should warn that `childFailed` cancels the others. Raises C4.
2. **Search combinations of earlier values when a branch can't be reached:** `compiler/routes.ts` and `compiler/artifacts.ts`. Give each issue its own pull request in the stand-ins, and drop near-duplicate paths. Raises C2.
3. **Make the fake follow the agent's branch and number each new pull request:** `compiler/artifacts.ts`, with a check in `compiler/completeness.ts` and a rule in `writer/GUIDE.md`. This would make C9 a fair test.
