## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true. On a later round, `previous` (also in `previous.json`) holds your last result and why you run again (`reason`): change only what that reason requires.

The library in `out/processes/` was checked **statically** (`check.sh --static`): with deterministic transitions every state's reachability, every rule's triggers and every read's writer are proved from the definitions, with no run. A few rules it could not prove: each reads several inputs together (a list of ids matched against another, a count against a parameter), so no input generated from one field's literals makes it hold. `model/brief.md` lists them (`NO CASE` lines, each naming the leaf, the event and the rule's `when`) and the leaves' asks and outputs. Write **only** their hand cases, in `out/processes/cases.json` (read it first when it exists, and keep its cases):

```json
{ "_params": { "Report": { "maxRounds": 2 } },
  "ApproveReport": [
    { "name": "a change to a section of the outline", "vars": { "sections": [{ "id": "costs" }] },
      "forms": { "approveReport": { "status": "answered", "value": { "decision": "change", "changedSections": "costs", "changes": "Add the tax credit." } } },
      "expect": "changesAsked" },
    { "name": "a section the outline lacks", "vars": { "sections": [{ "id": "costs" }] },
      "forms": { "approveReport": { "status": "answered", "value": { "decision": "change", "changedSections": "price", "changes": "x" } } },
      "expect": "reask" } ] }
```

A leaf by its key (or `<Process>/<Leaf>`); `vars`, `files` (path to text), `forms` (`status`, `value`), `outputs` (an agent state's returned variables), `children` (`[{ "status": "done", "end": "<event>" }]`), `visit`; `expect` an event, `reask` (a form asked again), `revise` (an agent sent back) or `WAIT`. For each listed rule: one case that makes it hold, expecting its event, with inputs the source allows; and, when it can fail on a mismatch, one that does not. `_params` sets a process's start parameters for its cases only: set one there only when a case needs a value other than its default (a parameter that changes routes, the `NEEDED` lines of the check, gets its own case with it set). Never override a parameter to make the main route pass: the generated paths (`check.sh --static --paths`) run with the defaults.

Then run the static check on your folder, once: `FSM_CLI=<fsmCli> bash <skillDir>/scripts/check.sh --static out` (a few seconds, no run). Each rule you gave a case should no longer be reported; fix a case the check refuses (`CASE FAILS`). Never write path files, fixtures or stand-in rows: nothing runs them.

**Keep your work as you go**: when `keepDir` is in your inputs, copy `out/processes/cases.json` there each time you write it (`mkdir -p "<keepDir>/out/processes" && cp out/processes/cases.json "<keepDir>/out/processes/"`): if your time runs out, the stage goes on with what is kept.

**A chart fault**: when a listed rule cannot hold for any input the source allows (a field no form asks, a comparison that is always false), the chart is wrong, not your cases: return `chartFault`: `{ "rules": ["<Leaf>:<event>"], "reason": "<what in which chart fails, naming the state>", "fix": "<the chart change>" }`.

Commands you run keep temporary files in `./.scratch/` inside your folder, never a fixed `/tmp/...` path.

Return the variable `written`: `["out/processes/cases.json"]` (with `chartFault` when you found one).

Done when `out/processes/cases.json` gives every rule the brief lists a case expecting its event.
