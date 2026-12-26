# Contracts

A part's **contract** is what its owner sees of it: the cells it reads from outside, the cells it writes up, the events its owner routes from it, the processes it spawns; for a child process, its parameters, its ends and the shared paths it exports and imports. `$K show` prints them as the chart has them, from the engine's scope analysis (`packages/fsm.process/docs/data-scopes.md`); `$K freeze` keeps them in `contracts.json`; `$K diff` compares.

## CONTRACTS.md

One table per level, a row per part, then the change log.

```md
## Level 1 (Talk)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Talk/Propose` | "A speaker proposes a talk (title, abstract, length)" | – | `var:proposal` | `submitted` | speaker |
| `Talk/Accept` | "The chair accepts, declines or asks a question…" | `var:proposal` | `var:decision` | `accepted`, `declined` | chair, committee |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Talk/Accept` | + outcome `asked` | "or asks a question" | `Talk`, level 1 |
```

- `reads`/`writes` name cells (`var:proposal`, `file:/blurb.md`, `shared:sections/*.md`, as `$K` prints them); each cell's description is in the chart.
- A **round** is one pass of step 3 over a level; each restart starts a new one. The change log is the record of restarts: its rows count them, their `owner` columns give the depth they reached.
- **Groups.** A part refined into states that share no cell is not a composite (D5): its states go in the parent in its place, and `contracts.json` keeps it as a group, `"groups": { "Talk/Accept": ["Chair", "Length", "Committee"] }` (keys of states in the group's parent), whose contract `$K` computes over the members (outcomes: events from a member to a state outside the group).
- `$K` counts a cell as inside a part (not in its contract) when every state using it is inside; a root output and a parameter (`param:x`) always count; a cell the part reads and writes is listed once, as a write.
- **Not a change:** a new inner state, a cell local to the part, a route back to the same part (`revise`, `reask`), wording of a description, a prompt. **A change:** anything `$K diff` prints as `CHANGED` or `GONE`.
