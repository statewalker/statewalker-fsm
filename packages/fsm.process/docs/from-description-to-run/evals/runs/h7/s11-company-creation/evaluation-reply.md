The compiled company-creation process scores **18 out of 24** and **fails C9**, the real-agent run. The uncommitted compiler and guide edits that appeared at 00:44 during my run are not mine, and they don't address any of these findings.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 1, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }, "total": 18, "C9": "fail" }
```

- **Reruns:** 65 of 66 scripted paths pass on both copies. The last one waits on a 15-day timer and passes once that is shortened. Both copies ended the same way with identical files.
- **C9:** the generated real-agent path expects the calendar agent to fail, so it has no answer when the agent succeeds. With the calendar review answered instead, the run ended `created` as expected.

## Findings that matter most
1. **Correct revisions are refused.** The lawyer asked a real agent to change only the shareholders' agreement. It did so correctly, but was refused three times because `articles.md` had not changed.
2. **Important paths are missing.** No path completes a one-founder company, takes a regulated one through to `created`, or has the client stop after a name is reserved. My own runs show that the process handles the first and third.
3. **The process departs from the source in two places.** The client cannot stop while the filing is being prepared. The beneficial-owner declaration is also created when no founder holds more than 25 percent.

## What the model could not express
**Stated by the model or compiler:**
- The name reservation is checked and renewed only just before filing, because no timer can run beside the other steps.
- Forms go to a role, not to a particular person.
- No path covers the calendar being refused at every round.
- A stop that the client turns down during identity checks, signing or payment is not offered again at that step.

**Not stated:**
- The client cannot stop while an agent is working.
- One uncleared founder does not end the file until all the other checks finish.
- If the client-file process itself fails, the whole run still ends, although the expert said a failure should not end the company creation.

## Top three changes
All three files are in `formalize3/`.

1. **`compiler/chart.ts`** (`keptOf` and the rule it feeds): accept a revision when any file the step writes has changed, including optional ones. This should raise C6.
2. **`compiler/compile.ts`**, with `routes.ts` and `simulate.ts`: this should raise C2 and C9.
   - Choose the real-agent path by looking at agents in child processes too.
   - Generate paths for client stops, single-item lists, and one success per branch.
3. **`writer/GUIDE.md`** (`cancel` and `spawn`): this should raise C3.
   - Say that `before` names the first step after the filing.
   - Say that a task that does not apply is left out of the list.

`evaluation.md` has the evidence and `evaluation.json` has all ten findings with their fixes; both are in the work folder. I changed nothing else in the repository and made no commits.
