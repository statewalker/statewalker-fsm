**s1-purchase-request, run n2 (Formalize3): 23 / 24.** `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository.

```json
{ "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }
```

- **C9:** not applicable. The process has no agent states, so there are no tiers, efforts or prompts to judge.
- **Reruns:** 15 of 15 paths pass on both fresh copies, with byte-identical traces. Every expected end and loop is covered, including sending back the same question twice.
- **My own paths:** five extra paths also end as expected. In one, a request edited from 900 to 1100 euros correctly goes to finance.
- **C5, the lost point:** two outcomes are false on one of their own state's events:
  - Order promises "rejection says why it was not ordered", but a declined form records no reason.
  - Request's outcome does not hold when the requester gives up before submitting.
- **C8:** 3 compiles, 2 check runs, 248 s of machine time, $1.478 and no dead end.

## Three findings that matter most
1. **The writer's guide treats a declined form as a rejection.** The first model followed it, so a manager leaving their own request to someone else would have ended it. That caused the only fix round. Order still works this way: turning its form down ends a request that has already been approved.
2. **The reviewers caught the Order problem, but it never reached the writer.** They ranked it medium, and only critical, high or simple-to-fix findings are sent on, even though a fix round was already running.
3. **The generated path checks miss some real faults.** I put seven faults into copies, and three passed all 15 paths:
   - Order no longer showing finance's note. The manager's and finance's sample comments are both "Comment 1", so the check can't tell them apart.
   - An edited reason not being saved.
   - The edit form no longer being pre-filled.

## What the model could not express
The one gap is which person answers a form. Forms go to a role, so "their manager" and the owner's rule that nobody approves their own request are only sentences in the messages. The model declares this as a departure. The engine can name specific people (`ctx.form`'s `to`), but the model has no field for it. Nothing else the source asks for is missing.

## Top three changes to raise the score
Paths are under `packages/fsm.process/docs/from-description-to-run/formalize3/`.

1. **`writer/GUIDE.md`:** say that a decline is not a verdict. It should return to the same step unless the source or the owner says it ends the work.
2. **`compiler/review.ts` (line 156):** send medium findings to the writer when a fix round is happening anyway.
3. **`compiler/completeness.ts`:** check each step's outcome against every event it can send, including a decline.

The path-check gaps cost no point here, but they could hide a real fault later. The fix belongs in `compiler/routes.ts`.

**Independence:** while checking the output format, I saw part of run n1's evaluation of this scenario, including its scores and fault table. The scores rest on n2's files and my reruns, but three of the seven faults I tried came from that table.
