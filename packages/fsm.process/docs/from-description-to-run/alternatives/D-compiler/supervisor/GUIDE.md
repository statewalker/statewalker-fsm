# The supervisor and its parts

D's writer guide (`../writer/GUIDE.md`) says what a model holds. Here one model is written by several sessions:

- **the supervisor** reads the whole source and writes the **top model** (`top.json`): every role, the root process
  complete, the questions to the owner. Each child process it hands to a **part** appears only as a **contract**
  (`contracts.json`). It alone decides what crosses a boundary: roles, the parameters a child gets, the files it hands
  back, its ends.
- **a part** (one session per contract, all at the same time) writes one child process (`part.json`), inside its
  contract. Inside, it decides everything. When it needs what the contract or the context does not give, it
  **escalates** instead of guessing.
- **code** merges the top model and the parts into one `model.json`, checks every part against its contract, and
  compiles and checks the whole with D's compiler.

## `contracts.json`

```json
{ "contracts": [ {
  "process": "Preparation",                     // the child process's name, as the root's spawn names it
  "description": "...", "outcome": "...", "src": "the source's words",
  "covers": "which part of the source it models (the sentences or headings), and what it must not model",
  "parameters": [ /* D parameter objects, exactly as the child declares them; the spawn binds every one without a default */ ],
  "ends": [ /* D end objects: the spawn's join and missing name these */ ],
  "exports": [ { "path": "confirmations/${params.owner}.md", "headings": [], "description": "what the parent reads in it" } ],
  "imports": [ "what it reads from the parent: its parameters, a shared file the parent wrote (path)" ],
  "roles": [ "the role ids it may use, all declared in top.json" ]
} ] }
```

A child hands a result back only through an export: a **write** step with `shared: true` at exactly the export's
path. Everything else it keeps inside.

## How to split

A part is a child process of the model: work done per item or at the same time (a spawn), or a step several
processes reuse (D's guide, `processes`). Give each such child its own contract. The root, and whatever the parts
share, stays with the supervisor.

## `part.json`

```json
{ "process": { /* one D process: name, description, outcome, src, parameters and ends exactly as the contract's,
                  cells, phases, steps, loops */ },
  "assumptions": [ { "what", "why" } ], "departures": [ { "what", "why" } ] }
```

## Escalations

A part writes `escalation.json` and stops, when its part needs what is not its to decide:

- a parameter, an end, an export or a role the contract lacks or gets wrong;
- a decision another part or the parent shares (an id, a format both sides read, who acts);
- a point the source leaves open where the answer changes a route across the boundary.

```json
{ "questions": [ { "id": "prep-1", "question": "...", "why": "what in the part depends on it",
                   "kind": "contract | owner", "options": ["..."], "default": "..." } ] }
```

A point the source leaves open *inside* the part, which changes nothing outside it, is not escalated: the part takes
its default and records it in `assumptions`.

## The supervisor's answers

`resolutions.json`, written by the supervisor after each round of escalations:

```json
{ "answers": [ { "id": "prep-1", "process": "Preparation", "answer": "...", "by": "supervisor | owner" } ],
  "ownerQuestions": [ { "id": "prep-1", "question": "...", "options": [], "default": "...", "src": "..." } ],
  "contractChanges": [ { "process": "Preparation", "what": "added parameter deadline" } ],
  "respawn": [ "Preparation" ] }
```

Every decision the supervisor makes is in a file the driver records (`resolutions.json`, `contracts.json`,
`top.json`, `context.md`), never only in its conversation.
