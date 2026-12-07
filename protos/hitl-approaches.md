# Four HITL approaches, one scenario

PROTOTYPES - throwaway. Built for [What is the input request envelope, and which request kinds are
there?](https://github.com/statewalker/statewalker-root/issues/603) to compare four ways for a
running FSM process to ask people for input and show them information:

| Folder | Approach |
|---|---|
| `hitl-state-data/` | **A. State data.** Each active state owns observable, versioned state data (display blocks, input requests, intents) stored in the snapshot. Clients speak a JSON client protocol (`hello`/`welcome`, `subscribe`/`snapshot`/`changed`/`removed`, `write`/`accepted`/`refused`) over a `MessageChannel`. First accepted write wins. |
| `hitl-commands/` | **B. Commands.** An input request is a command call on a `@statewalker/shared-commands` bus (`Command.required(...)` per kind); views listen and claim; the answer is the call's result. |
| `hitl-slots/` | **C. Slots.** A state publishes its UI elements (display blocks, input requests with `answer`/`decline` callbacks) on a keyed `@statewalker/shared-slots` slot on entry and withdraws them on exit; every view observes the slot. |
| `hitl-combined/` | **D. Combined.** A's state data is the source of truth; an adapter mirrors every active state's state data into a keyed slot (registered on entry, replaced on change, disposed on exit); intents are published as command declarations with handlers; process code may call host commands through a port, results recorded. |

## The scenario (the same in every folder)

A process `expense` built on `@statewalker/fsm` (`FsmProcess`, see `packages/fsm/README.md`):

```
expense
  Collect   asks a `questions` request: title (string), amount (number), receipt (string, format uri,
            a `run:` reference to a file); shows a markdown display block. Answered -> Review.
  Review    shows the collected expense (display block) and asks an `approval` request
            (decision: approve | revise | reject, comment required unless approve), addressed to
            answerers of kind "person". approve -> Done, revise -> Collect (prefilled with the
            previous values as default), reject -> Rejected.
  Done, Rejected   final; show a markdown block only.
```

The form of every request is **declared as data** (a JSON Schema of the answer, within the subset
Claude structured outputs and MCP elicitation both accept), not built in view code.

## The checks (vitest, in `tests/`)

1. **Declare**: the requests are declared by the process, as data.
2. **Many places at once**: two views attached at the same time, a text view (what a CLI would
   print) and an A2UI view (see below), both show the open request. The A2UI view answers through
   an A2UI action; the text view then shows the request answered or withdrawn; a second answer to
   the same request is refused and the refusal is visible to its sender.
3. **Late joiner**: a third view attached after the request opened shows it, identical to the
   others.
4. **Stop and restart with the UI serialized**: while `Review` waits, stop the engine and keep
   **only one JSON string** (no live objects, no closures). Build a new engine from that string,
   attach fresh views: they render exactly what the old views rendered (compare their outputs),
   the request is still open, answering it reaches `Done`.
5. **A2UI**: the A2UI view produces A2UI v0.9-shaped messages (`createSurface`,
   `updateComponents`, `updateDataModel`, `deleteSurface`; flat component list, root id `root`,
   data bindings `{ path }`) generated from the request's schema, and turns an A2UI
   `action { surfaceId, name, context }` back into the answer. Withdrawal sends `deleteSurface`.
   Reuse the trimmed protocol types in `protos/process-explorer-a2ui/src/a2ui/protocol.ts` (copy,
   do not import across prototypes).

Plus `pnpm typecheck` and `pnpm check` (Biome) pass in the folder.

## The report (each folder's `README.md`)

- how each check is met, or why it cannot be;
- size: lines of non-test source (`wc -l src/*.ts`), and the number of concepts a process author
  and a view author must learn;
- what it takes to add a new request kind, and to add a new kind of view;
- what was awkward, and what the approach does better than the others.

## Results (2026-12-07)

All four pass the five checks, `pnpm test`, `pnpm typecheck` and `pnpm check`. Each folder's
README holds its own report.

| | A. State data | B. Commands | C. Slots | D. Combined |
|---|---|---|---|---|
| Source lines (`src/*.ts`) | 1072 | 768 | 735 | 1133 (incl. 101 remote protocol) |
| Concepts: process author / view author | 6 / 5 | n/a | 5 / 5 | 5 / 3 |
| Simplicity | authors simple, engine heavier | engine simplest (one awaited call), but needs a `RequestHub` and 3 coordination commands | shortest path from state to screen | one truth plus an adapter with three faces |
| Many places at once, late joiners | native (snapshot on subscribe) | only through the hub; the bus has one claimer and no late delivery | native (`observe` gives the current map) | native (slot and remote alike) |
| Second answer refused, visible to sender | yes, four named reasons | through the hub, as a call result | only in-process, as a return value; cannot tell "answered" from "withdrawn" | yes, four named reasons, also over the wire |
| Stop and restart from one JSON string | free: the UI is in the FSM dump | re-issue the calls from envelopes kept in each state's dump; hub must be up first | each state keeps its declarations as data beside the slot and republishes on restore | free: the snapshot is the UI, the adapter rebuilds the slot |
| Remote views (CLI, mobile, worker) | yes (the protocol) | no | no (closures, sync returns) | yes (the protocol beside the slot) |
| A2UI alignment | natural: object = surface, version = `updateDataModel`, removal = `deleteSurface` | neutral | good | good, refusals at `/error` |

Findings shared by several prototypes:

- **Cross-field rules** ("comment required unless approve") fall outside the schema subset in
  every approach; A declared them as data, the others as code.
- **Keyed slots cannot replace a value under an id** (`register` throws on a different value), so C
  and D dispose then register, and views must batch per microtask and remember the last version to
  tell "answered" from "withdrawn".
- **Commands fit one-handler actions** (D's intents), not requests shown in many places (B).
