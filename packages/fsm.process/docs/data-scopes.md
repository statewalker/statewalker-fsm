# Data scopes

States are grouped where they share data. A state says what it reads and what it writes; a
variable or file that two states use lives in their nearest common ancestor, which declares it.
A process says what it takes from outside and what it gives back, so the interactions between
processes can be read off the definitions, without running anything. This is the rule
`fsm-process validate` checks (D1–D5, X1–X3) and `fsm-process scopes` and `fsm-process
sequence` print (the analysis is `src/definitions/scopes.ts`).

## A worked example: the Newsletter

`examples/processes/Newsletter` plans sections (a person names them), spawns one NewsSection
child per section, composes the document and has it reviewed. `fsm-process scopes
examples/processes --process Newsletter` prints:

```text
process Newsletter
cell                scope           readers                  writers
file newsletter.md  Newsletter      Compose,Review           Compose
var decision        local Review    -                        Review
var note            Newsletter      Sections                 Plan,Review
var redo            Newsletter      Sections                 Plan,Review
var sections        Newsletter      Compose,Review,Sections  Plan
var written         local Sections  -                        Sections
imports: parameters title; shared sections/*.md
exports: ends withdrawn, lost, published
Newsletter: shares newsletter.md, note, redo, sections; reads from outside -; writes up -
```

`sections` is written by Plan and read by Sections, Compose and Review, all children of the root,
so the root declares it:

```json
{
  "key": "Newsletter",
  "cells": {
    "files": [{ "path": "newsletter.md", "description": "The newsletter, in Markdown." }],
    "variables": [
      { "name": "note", "description": "What the reviewer asks of the sections sent back." },
      { "name": "redo", "description": "The ids of the sections the reviewer sends back." },
      { "name": "sections", "description": "The sections, in order: { id, heading }." }
    ]
  }
}
```

`decision` is Review's alone: it stays local, nothing declares it above Review. Were Compose and
Review grouped in a composite `Finish`, `newsletter.md` (used by those two only) would move to
`Finish`'s `cells`, and `sections` would stay at the root: Plan, outside `Finish`, writes it.
That composite is worth having because its states share a file; a composite whose states share
nothing has no reason to exist (D5).

## Cells and access

A **cell** is a variable or a file of the instance, keyed by its name (`var:sections`,
`file:/newsletter.md`, a declared pattern such as `out/*.md` for the files it matches). Each
state's access to a cell is one of:

| Access | Declared as | Inferred from |
|---|---|---|
| reads | `inputs` | a table's expressions (`vars.x`, `files["p"]`, `"p" in files`), form texts and defaults, a `write`'s content, a `spawn`'s list, key and parameters, a timer's `at` path, a trigger's watches (`var:x`, `file:/p`), a handler's `ctx.variables.x` |
| writes (updates) | `outputs` | a rule's `set`, a `spawn`'s `into`, a `write`'s path, a trigger's `assign`, a handler's `ctx.variables.x =` and `ctx.files.write("p", …)` |
| reads and writes | `inputs` and `outputs` both | a rule that tests the file its entry writes (Compose's `files["newsletter.md"] != ""`) |
| creates | `"creates": true` on an output | (declared only) |

So no new syntax is needed for reads and writes; `creates` marks the one state that first
produces a cell (D4 warns when two do). Inference never sees a name made at run time
(`vars[name]`, a path built in a helper); declare those.

## Scope

A cell used by one leaf is local to it. A cell used by two or more leaves is **scoped** at their
nearest common ancestor: that composite (or the root) declares it, in its `cells`, `inputs` or
`outputs`, or a composite above it does. `cells` is the composite's own declaration: what its
substates share. A composite's `inputs` and `outputs` declare cells too (they cross its boundary:
read from outside, written up).

**Exempt:** the parameters (imports, declared by the manifest's `parameters`) and the manifest's
`imports.files`; the engine's own cells, which belong to one state by name: a table agent's
`event` claim, a table's rounds or re-ask counter (`<State>_rounds`, or `rounds.counter`); reads
by a computed name. `state.*`, `forms`, `children` and `constants` are not cells.

| Rule | Severity | Checks |
|---|---|---|
| D1 | warning (`--strict` fails) | a cell used by states in two or more places is declared at their nearest common ancestor or above; one line per scope, naming the cells and their users |
| D2 | warning | a composite's `cells` entry is used by two or more of its children: one child (or none) using it means "declare it lower" |
| D3 | error, or warning | a cell read is written by some state, or is a parameter or an import. An error for a variable of a process with a parameter schema; a warning for a file (a person may upload it) and in a process without a parameter schema (any start value may come in). Lenient where code names the cell: code may write it unseen |
| D4 | warning | at most one state `creates` a cell |
| D5 | warning | a composite groups states that share cells: one whose states share no cell scoped at it (while cells cross it), or whose contract (cells read from outside plus cells written up, at least 4) is more than twice the cells it shares. A cell it declares in its own `outputs` and its leaves write (a phase composite's result) counts as shared, not as crossing; so does one that a leaf of it writes and another leaf of it reads, whoever else reads it. A composite whose own states go round (draft, review, draft again) is a stage of the process, and never warned about |

D5 follows the evidence of the Formalize grouping experiments (formalize/GROUPING.md): grouping
at every level made libraries 1.2 to 2 times larger, with more cross-group transitions and no gain
in understanding; groups were independent only when their contract was small. `fsm-process
scopes` prints each composite's contract (`shares …; reads from outside …; writes up …`).

## Process interface: imports and exports

A process **imports** its parameters (always, from `process.json`'s `parameters`; a parent binds
them in its spawn, which B2 checks), the files of its instance it is given (a continued run's,
`imports.files`) and the shared-data paths it reads (`shared["p"]`, inferred; `imports.shared`
when its code reads them). It **exports** the shared-data paths it writes (a `write` with
`"shared": true`, a handler's `ctx.shared.write("p")`; `exports.shared`), the events its root
ends with (what a parent joins on: `children.all(c, c.end == "published")`) and its root's
outputs.

```json
{
  "name": "NewsSection",
  "exports": { "shared": [{ "path": "sections/*.md", "description": "One file per section." }] }
}
```

A computed path becomes a pattern, its computed parts `*`, with the parameters they are made of:
NewsSection's `"sections/" + params.id + ".md"` exports `sections/*.md`, keyed by `id`. The
parent's cells a child's exports update are the shared paths the parent reads
(Newsletter's Compose reads `sections/*.md`), and the spawn's `into` variable.

| Rule | Severity | Checks |
|---|---|---|
| X1 | error | no two children of one process write one shared path: the children of a fan-out (`spawn.forEach`) write paths keyed by a parameter bound to the item (`id: item.id`); two processes one parent spawns (and the parent itself) write paths that cannot be the same file. An export declared `"merge": true` is exempt (both, for two processes) |
| X2 | error | a shared path a process reads is written by some process of the library |
| X3 | warning | with `exports` declared, every shared path the process writes is among them, and each is written |

## Sequence diagrams

`fsm-process sequence <library> [--process X]` prints a Mermaid `sequenceDiagram` of a process
and the processes it spawns. Participants are the processes, their agents (`<P>_agent`), the
people their forms ask (`Person`), code (`System`) and the run's shared data. Messages are the
forms asked and answered, the agent calls (with the cells they read and write), the shared paths
written and read, the spawns (with the parameters bound, in a `loop` for a fan-out) and the ends
the parent joins on. Order is the order the transitions reach the states (breadth first from the
initial transition); a transition back to a state already shown is a note (`again: Review —redo→
Sections`).

```mermaid
sequenceDiagram
  participant Newsletter as Newsletter
  actor Person
  participant Shared as Run's shared data
  participant NewsSection as NewsSection
  Newsletter->>Person: Plan: asks outline
  Person-->>Newsletter: answers outline
  Shared-->>Newsletter: Sections reads sections/*.md
  loop each item of vars.sections
    Newsletter->>+NewsSection: Sections spawns NewsSection (title, id, heading, note)
      NewsSection->>Person: Write: asks text
      Person-->>NewsSection: answers text
      NewsSection->>Shared: Publish writes sections/*.md
    NewsSection-->>-Newsletter: dropped | published (Sections joins)
  end
  Shared-->>Newsletter: Compose reads sections/*.md
  Newsletter->>Person: Review: asks review
  Person-->>Newsletter: answers review
  Note over Newsletter: again: Review —redo→ Sections
```

The same analysis lists the **data-flow edges** of a process (`dataFlows(scopes)`,
`fsm-process scopes --flows`): for each cell, an edge from each state that writes it to each other
state that reads it (`flow Plan -> Compose: variable sections`). Formalize's layer-1
verification can check those edges against the source: every hand-off the description names
(this step uses what that step produced) is an edge, and every edge is one the description names.

## API

`analyzeLibrary(processes)` (the `processes` of `validateLibrary`) gives each process's
`ProcessScopes`: `states` (each `StateAccess`: reads, writes, creates, shared reads and writes,
its spawn, whether it joins, its roles), `cells` (each `Cell`: readers, writers, scope,
declarations), `contracts` (each composite's) and `interface`. `cellTable`, `dataFlows` and
`sequenceDiagram` print them.
