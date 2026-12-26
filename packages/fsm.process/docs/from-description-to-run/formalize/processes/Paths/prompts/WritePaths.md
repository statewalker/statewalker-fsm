## Where you are

`context` (read it with `read_data`) places this work: `parent` is the state that spawned you, serving `goal`. Your work is one part of that state's outcome: `part` is what you own, `siblings` what the other children own. Ask questions and write files only for your own part; leave the siblings' parts, and what `part` leaves to another stage, to them. On a later round, read `previous` and change only what the answers or its `reason` require.

Write the **path files** that run the library in `out/processes/` to every end, and the **fixtures** (fakes of outside systems) they use.

Read the charts in `out/processes/<Name>/process.fsm.json` (states, events, form ids under `asks`, ends), `model/model.json` (ends, loops, person's states, outside systems with their fakes) and `source.md`. With `read_data`, read `skillDir`, `fsmCli` and `reason`. Your models, read with Bash (`cat`, `ls`): `<skillDir>/example/paths/*.json`, `<skillDir>/example/fixtures/`. Code written by a parallel stage may be missing; when `out/processes/*/scripted/` exists (a later round), make the answers and checks fit what its stand-ins do. A `reason` names what failed last time: fix that path.

## A path file: `out/paths/<name>.json`

```json
{
  "process": "Root",
  "expect": "published",
  "params": { "repo": "$FIXTURES/repo" },
  "route": ["Review:sendBack", "Draft", "Review:accepted", "!Dropped"],
  "visits": { "Draft": 2 },
  "forms": { "review#2": "the second draft" },
  "files": { "draft.md": ["\n# Summary", "!TODO"] },
  "vars": { "verdict": "accept" },
  "answers": [
    { "request": "review", "value": { "decision": "sendBack", "comment": "Add a summary." } },
    { "request": "review", "value": { "decision": "accept" } }
  ]
}
```

- `process`: the root; `expect`: the event the run ends on (engine events count).
- `answers` are played in order, each to the next open form with that ask id: `{ "request", "value" }` (the form's schema: `approval` takes `{ "decision": "approve" | "reject" }`, `choice` `{ "choice" }`), or `{ "request", "decline": "<reason>" }`. An agent's own asks are `agent-ask-1`, `agent-ask-2`….
- Checks (all optional): `route` (states in order, `"State:event"`, `"!State"` never, `"root.1/State"` in a child), `visits` (entries per state), `children` (spawns per process), `files` (a file containing texts, `"!text"` absent, `""` written; `shared/<path>`, `root.1/<path>`, `fixtures/<path>`), `forms` (`"<ask id>#<n>"`: the form's message holds a text), `vars` (a root variable at the end). Check what the outcome promises and the inputs drive, not a stand-in's wording.
- `"$FIXTURES"` becomes a fresh copy of `out/fixtures/` per run; `"$NOW+<ms>"` the start time plus ms (a deadline). A wait the path must shorten is a parameter (`"replyWindowMs": 1000`).

## Paths to write, in this order

1. Every end, with what the source requires there.
2. Every loop of the model: one path looping twice (`visits` ≥ 2), one reaching its bound (`visits` pinned) when it has one, one leaving normally after a round. A loop with no bound (`bound: null`, a person leaves it) gets no bound path.
3. Every loop through a person (a person's state sends the work back or does it again), the **repeat**: the reviewer asks the same question twice and the work comes back unchanged the second time; `visits` pinned, and `forms` checks the reviewer's next form (what it shows of the unchanged work), then the run leaves the loop.
4. Every person's decline, answered with `decline` (never a reject): one path per place declines lead.
5. A `failed` route through an input the real agent reads (a parameter naming a missing resource, `"$FIXTURES/missing"`); a child's `childFailed` the same way.
6. Each branch of a "done when" with alternatives; each outside system's partial effect when a check after it fails.

A spawned child is given the spawning state's context as parameters (the goal, the state's description, its part, on a redo the reason and previous result): one path pins a child's part through its files (`root.1/<path>`) or the parent's `vars`.

**Tell paths apart**: two paths ending on one event need a check the other fails (name the inner state making the difference, or a `vars`/`files` value only one reaches).

## Fixtures: `out/fixtures/`

Repositories, trackers, folders and linked documents a parameter names. `fixtures/setup.sh` builds what cannot be written as files (`git init`, commits with fixed dates); `fixtures/bin/<tool>` is first on the run's `PATH`, a one-line wrapper running a script under `fixtures/.server/` that keeps its state and logs each call to `.server/log.jsonl`. Parameters name only the visible world (`$FIXTURES/repo`), never `.server/`.

## The index: `model/paths.json`

```json
{ "paths": [
  { "file": "out/paths/sendback.json", "expect": "published", "covers": ["published", "loop:I5:twice", "loop:I5:exit"] },
  { "file": "out/paths/same-question.json", "expect": "published", "covers": ["loop:I5:repeat"] },
  { "file": "out/paths/drop.json", "expect": "dropped", "covers": ["dropped", "decline:Review"] }
] }
```

`covers` names each end (by name), each loop as `loop:<loop item>:twice`, `loop:<item>:bound` (only a loop with a bound), `loop:<item>:exit`, `loop:<item>:repeat` (a loop through a person), and each person's decline as `decline:<state id>`.

Return the variable `written`: every file you wrote under `out/`, as paths from your folder.

Done when every end, loop round (twice, exit, bound when it has one, repeat through a person) and person's decline of the model is covered by a path whose file exists and whose `expect` matches the index.
