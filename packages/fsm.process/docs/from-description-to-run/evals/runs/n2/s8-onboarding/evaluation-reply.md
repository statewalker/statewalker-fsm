The library scores **18 / 24**. Everything the source asks for is there and all 30 generated paths pass, but four of the ten expected paths were never generated. I also found one real defect in the escalation loop. `evaluation.md` and `evaluation.json` are in the work folder.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 2 | 2 | 2 | 3 | 3 | 3 | **18** | n/a (no agent states) |

**How it was run:** plain `check.sh` stops on both copies before any path, on a rule finding I judge a false positive. I ran the paths with the layer checks off, in copies whose timers pass at once. All 30 ended the same way on both copies, with the same child counts and shared files.

## Three findings that matter most
1. **Missing paths (C2):** no path covers escalation with a new date, escalation cancelled, no buddy named, or a returned request that is then completed. My own probes of all four ended as expected, so this is a gap in the tests, not in the behaviour.
2. **Lost confirmation (C3):** IT confirms during the escalation, then the Head of People starts to move the date but keeps it. IT is then asked to order the laptop again, although `shared/confirmed/IT.md` exists. No path or reviewer caught this.
3. **Structure forced by the model (C4):**
   - The Head of People's one decision is split into two asks without fields, over nested child processes.
   - IT, Facilities and Payroll share one child type instead of having three.

## What the model could not express
- **Stated departures:**
  - There is no holiday calendar.
  - The next working day is counted from when a step is entered.
  - A form with fields cannot stand beside running children.
  - Forms go to a role, not to the named buddy.
- **Not stated:** one spawn step can start only one kind of child process.
- **Missing from the library:** only the kept confirmations in finding 2. The welcome email is a People Ops form, not the agent step the scenario expected, and the mapping gives no reason.

## Top three changes
All files are under `formalize3/`.
1. **`compiler/children.ts` (line 254) and `compiler/routes.ts`:** try a child's deadline when it is the only way to an end outside the join, and leave optional fields blank where a later decision reads them. This should generate three of the four missing paths. The fourth needs the returned request to go on to completion.
2. **`model.schema.json`, with `compiler/chart.ts`:** allow a full form beside a spawn, and several child processes in one spawn. This would remove the nesting behind the defect.
3. **`writer/GUIDE.md`, with `compiler/completeness.ts`:** a spawn that a loop re-enters must read finished work from `shared`, and a check should report one that reads only its parameters.
