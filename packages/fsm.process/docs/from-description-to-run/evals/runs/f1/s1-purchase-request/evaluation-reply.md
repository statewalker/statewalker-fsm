**Total: 23/24.** The library is valid and passes everything I reran. The one lost point is in C4.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | n/a (no agent states) |

- **Reruns:** all 10 paths pass on both fresh copies, with byte-identical traces. They cover every expected path, including two send-backs with an unchanged resubmission.
- **My probes:** three extra paths also pass: blank answers are asked again, 1000.01 goes to finance, and an amount raised during the edit goes to finance.
- **Effort:** two compiles, one check, 82 s of machine time and $0.542. The writer's own check runs aren't recorded, so C8 doesn't count them.

## Three findings that matter most
1. **The manager's verdict doesn't flow up (C4).** The outcome of `ManagerReview` names `managerVerdict`, but its declared outputs are only `item`, `why` and `amount` (`process.fsm.json:204`, `:245-273`).
2. **Some generated `forms` checks test fixed wording, not data.** Rewording finance's message, with the same data, fails three correct paths. Removing the pre-filled values from the requester's edit form still passes all 10.
3. **Any manager can decide any request.** The source says "their manager", but the model can only address a role.

## What the model could not express
The requester's own manager is the only declared departure. The engine can already address one person, through `to` in `ctx.form`, but the model's schema has no field for it. The library lacks nothing else the source asks for.

## Top three changes
Only the first would have raised this score; the other two improve the proof and the fidelity.
1. **`formalize3/compiler/chart.ts`**: make a phase declare the cells its outcome names, with a matching check in `completeness.ts`.
2. **`formalize3/compiler/simulate.ts`**: build `forms` checks from the inserted values only, and cover pre-filled values.
3. **`formalize3/model.schema.json`**: add an optional `form.to` naming one person, with support in `chart.ts` and `writer/GUIDE.md`.

**Unexplained:** the rules check counted 1201 cases on my full copies but 407 in the session's log. It passed both times, and I didn't trace the cause.

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository, and made no commits.
