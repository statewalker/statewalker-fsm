The s11 library scores **17 / 24 and C9 passes**, but the session that produced it ended `failed`. Its `Answer` call hit the 2400 s limit, so none of the expert's ten answers reached the library, and there is no `RESULT.md`.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 0 }, "total": 17, "C9": "pass" }
```

- **Path runs:** both fresh copies gave the same results: 53 of 54 scripted paths pass. The 54th waits on a 15-day deadline, so it can only pass on a short-timer copy, and it did so twice.
- **Coverage (C2):** 14 of the 17 expected paths exist. Missing are one founder, shares wrong once then corrected, and the client stopping after the name is reserved. I wrote probes for all three and they pass, so only the generated paths are missing.
- **C9:** the real-agent path never reaches `ListLicences`, so no real agent has run that state.

## Three findings that matter most
1. **An assistant's failure is treated as the client stopping.** If the calendar assistant fails after registration, the run invoices the client for stopping. It then asks for the registered company's name to be released. Four generated paths expect this ending and pass.
2. **The model check did not finish on the changed model.** One check was stopped at 10 minutes and another at 580 s. The writer spent the rest of the call profiling the compiler instead of applying the answers.
3. **A failed `Answer` call throws the run away.** There was no `Check` and no report, although a library that compiles was already on disk.

## What the model could not express
- **Work after a cancel:** the invoice and the name release needed a parent process around a one-item child.
- **Which end a child reached:** the parent guesses it from which files exist, which leads to finding 1.
- **A clock running beside other work:** the 30-day reservation became a question to the case manager (declared departure).
- **A form for one particular founder,** and **a refusal that ends the file at once** (both declared departures).

## Top three changes
Paths are under `formalize3/`.

1. **Limit the check's time.**
   - `compiler/routes.ts` and `compiler/children.ts`: cap the search.
   - `check-model.sh`: add a time budget.
   - `processes/Formalize3/process.fsm.json`: send a failed `Answer` on to `Check` or `Report`.
2. **Keep a child's failure apart from its other endings.**
   - `compiler/model.ts` (`settleChildren`): give the failure its own event and end in the parent.
   - `model.schema.json`: let a cancel lead to a step, and let `spawn.missing` name one event per child end.
3. **Generate the missing paths.**
   - `compiler/routes.ts`: add client stops inside a child, and one-item lists.
   - `compiler/artifacts.ts`: have a correction form get a right answer on a later visit.

The repository has uncommitted compiler edits to this same route search. The writer did not make them, and I did not test them. I added only `evaluation.md` and `evaluation.json` to the work folder and made no commits.
