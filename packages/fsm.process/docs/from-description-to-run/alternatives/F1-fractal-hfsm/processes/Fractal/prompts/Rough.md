Draft the whole process **at its coarsest level**: a few **parts**, each with its **contract** and nothing inside it. Each part is refined later, in parallel with the others, by its own call that sees only its contract; so the contracts must isolate the parts.

Read `source.md` whole, `questions.json` and the owner's `answers` (follow them; where a question has no answer, take its `recommended`). Read `<skillDir>/reference/chart.md` for the engine's vocabulary (paths are under Inputs).

**Parts.** One part per goal of the source: a workflow someone drives to an end, a lifecycle an entity goes through, or a phase. A simple source (one request handled by a handful of steps, about 8 or fewer) is **one part**. Otherwise 2 to 6, cut where little data crosses: a part that shares nothing with the others is ideal. Work per item or in parallel stays inside the part that starts it. Each part: `id` (PascalCase), `purpose` (imperative), `outcome` (a fact a rule can check at its exit), `sourceLines` (`[[from, to]]` of `source.md`), `roles` (the source's actors, never people's names), `inputs` and `outputs` (variable names it reads from and hands to other parts), `exits` (`{ event, meaning, to }`, each one fact in camelCase; `failed`, `timedOut`, `checkFailed` are the engine's: leave them out).

**Contracts.** `contracts.parameters`: outside resources and the settings the source says may vary (`{ name, schema, description, default?, examples? }`; an object parameter gets `examples`). A duration or limit the source fixes is no parameter: the part keeps it. `contracts.variables`: only what crosses parts (`{ name, schema, description, producedBy, usedBy }`, `schema` with a `type`). One writer per variable; each input is a parameter or written by a part on every route reaching the reader.

A part that would hold more than about 8 states splits where the source's sections or steps change what they share. List the root's `outputs` (`{ "variables": [{ "name" }], "files": [{ "path" }] }`): what the run hands its caller.

**Routes.** `transitions` `[from, event, to]`: `["", "*", "<first>"]`, then every exit of every part to a part or `""` (an end of the run). `ends`: `[{ "name", "requires" }]`, one per end the source names.

Write `rough.json`:

```json
{ "process": "Leave", "description": "imperative", "outcome": "a fact", "roles": ["employee", "team lead"],
  "parts": [{ "id": "Review", "purpose": "…", "outcome": "…", "sourceLines": [[3, 9]], "roles": ["team lead"], "inputs": ["request"], "outputs": ["decision"], "exits": [{ "event": "approved", "meaning": "the lead approved", "to": "Book" }] }],
  "contracts": { "parameters": [], "variables": [{ "name": "request", "schema": { "type": "object" }, "description": "…", "producedBy": "Ask", "usedBy": ["Review"] }] },
  "transitions": [["", "*", "Ask"], ["Ask", "submitted", "Review"], ["Review", "approved", "Book"], ["Book", "booked", ""]],
  "ends": [{ "name": "booked", "requires": "…" }], "agent": { "tier": "normal", "effort": "medium" } }
```

`agent` is the commonest tier and effort of the agent work the source has (design big/high, writing and judging normal/medium, extraction small/low).

Then check it with code: `node tools/skeleton.mjs <fsmCli> <checkScript>`. It builds a coarse library (each part a stub with your contract), validates it strictly and checks reachability and data flow. Fix every `CONTRACT`, `VALIDATE` and `STATIC` line and run it again until it prints `skeleton: ok`; `advisory:` lines may stay. Keep temporary files in `./.scratch/`.
