## Where you are

`context` (read it with `read_data`) places this work: `parent` is the state that spawned you, serving `goal`. Your work is one part of that state's outcome: `part` is what you own, `siblings` what the other children own. Ask questions and write files only for your own part; leave the siblings' parts, and what `part` leaves to another stage, to them. On a later round, read `previous` and change only what the answers or its `reason` require.

Write the **path files** that run the library in `out/processes/` to every end, the **fixtures** (fakes of outside systems) they use, and the **stand-ins' rows**: what each agent state does on each path, as data the fixed player plays.

Read the charts in `out/processes/<Name>/process.fsm.json` (states, events, form ids under `asks`, ends), `model/model.json` (ends, loops, person's states, outside systems with their fakes) and `source.md`. With `read_data`, read `skillDir`, `fsmCli` and `reason`. Your models, read with Bash (`cat`, `ls`): `<skillDir>/example/paths/*.json`, `<skillDir>/example/fixtures/`. The code stage runs after you, from your files: the charts' events tables decide the routes, so your rows and answers must make the tables' rules hold (read each rule's `when`). `out/logs/residue.json` lists the leaves with code: a leaf of kind `standin` gets a coded stand-in, not rows; its fakes come from your `out/fixtures/`, so write there everything it will read. A `reason` names what failed last time: fix that path.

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

The engine's `rounds` (an agent's malformed answer sent back, `max` times then `onExhausted`) need no path of yours: after you, this stage writes `sendback-<state>` and `bound-<state>` from the first path through each checked agent state, with their own stand-in rows. Its row for each is every required output empty of its type and the files empty, claiming the first rule that checks evidence. Write the send-backs only a source names (a real state of the item, a person's comment), never a `bound-*` or `sendback-*` path; when such a path fails because that empty answer passes the rule or breaks a schema, write its row yourself, `"when": { "path": "bound-<state>" }` (or `sendback-<state>`): outputs the schemas allow and the success rule refuses.

7. When the library has agent states, the **real-*** paths (`out/paths/real-<name>.json`), run only with the real agent: one straight path to the main end, and one through an agent loop (a send-back or a question round) when the library has one; realistic parameters, checks on what the outcome promises (never a stand-in's wording or value, never an exact visit count), and answers that tolerate extra rounds: in each loop a person drives, give one answer more than the scripted path needs (a real agent may ask a second round).

A spawned child is given the spawning state's context as parameters (the goal, the state's description, its part, on a redo the reason and previous result): one path pins a child's part through its files (`root.1/<path>`) or the parent's `vars`.

**Tell paths apart**: two paths ending on one event need a check the other fails (name the inner state making the difference, or a `vars`/`files` value only one reaches).

## Stand-ins: `out/processes/<Name>/scripted/standins.json`

One list of rows per agent state (every leaf with an `agent` block but those residue.json lists as `standin`); the fixed player (`lib/standins.ts`, written for you) plays the first row that applies:

```json
{ "Draft": [
  { "when": { "reason": { "contains": "delivery" } }, "files": { "proposal.md": "# Proposal\n\n## Risks\n\n- Late.\n" }, "outputs": { "event": "drafted", "amount": 1240, "risks": ["Late."] } },
  { "when": { "request": { "contains": "monitors" } }, "attempt": 1, "files": { "proposal.md": "# Proposal\n" }, "outputs": { "event": "drafted", "amount": 1150, "risks": [] } },
  { "ask": [{ "message": "Which budget?" }], "outputs": { "event": "drafted", "budget": "{{ask.0.value.text}}", "amount": 1150, "risks": ["Late."] } }
] }
```

- `when` (all must hold): an input variable's name, `reason` (how the previous visit ended: a send-back's or a person's comment), `file:<path>` (a run file); each a value (equal), `{ "contains": "…" }`, `{ "matches": "<regex>" }` or `{ "absent": true }`. `attempt`: the visit number (1, then 2 after a send-back). A row with no `when` and no `attempt` is the fallback: put it last, and never give one to a state whose result picks a branch (each path's row is chosen by what that path gives).
- `files` the files the real agent writes, `outputs` the variables it returns (`event` one of the table's events); a row that should be sent back (a missing heading, an empty list) is how a path drives a send-back loop. `ask`: questions the agent puts to a person mid-turn, answered by the path as `agent-ask-1`…; `"{{ask.0.value.<field>}}"`, `"{{inputs.<name>}}"`, `"{{reason}}"`, `"{{visit}}"` fill strings. `fail`: the agent could not work (a missing resource): the visit fails.
- Decide only from what the real agent also gets; every row a path relies on is reached by that path's inputs and answers.

## Fixtures: `out/fixtures/`

Repositories, trackers, folders and linked documents a parameter names. `fixtures/setup.sh` builds what cannot be written as files (`git init`, commits with fixed dates); `fixtures/bin/<tool>` is first on the run's `PATH`, a one-line wrapper running a script under `fixtures/.server/` that keeps its state and logs each call to `.server/log.jsonl`. Parameters name only the visible world (`$FIXTURES/repo`), never `.server/`. A skill an agent state uses (its `agent.tools` has `Skill`, or its prompt names one) gets a stub at the path its prompt reads when the Skill tool does not know the skill: `out/fixtures/<folder>/.claude/skills/<name>/SKILL.md`, `<folder>` the one the parameter the prompt names gives (`$FIXTURES/repo`). The agent runs in a copy of the run's files, so the Skill tool never loads a fixture's `.claude/skills/`: the prompt's Read is how the stub is found.

## The index: `model/paths.json`

```json
{ "paths": [
  { "file": "out/paths/sendback.json", "expect": "published", "covers": ["published", "loop:I5:twice", "loop:I5:exit"] },
  { "file": "out/paths/same-question.json", "expect": "published", "covers": ["loop:I5:repeat"] },
  { "file": "out/paths/drop.json", "expect": "dropped", "covers": ["dropped", "decline:Review"] }
] }
```

A `real-*` path is indexed too, with `"real": true`. `covers` names each end (by name), each loop as `loop:<loop item>:twice`, `loop:<item>:bound` (only a loop with a bound), `loop:<item>:exit`, `loop:<item>:repeat` (a loop through a person), and each person's decline as `decline:<state id>`.

**Running them**: run only the paths you wrote or changed, one call naming them (`FSM_CLI=<fsmCli> bash <skillDir>/scripts/check.sh out <name> <name>…`, `out/` being a work folder), never every path: the parent's Verify runs them all next.

Return the variable `written`: every file you wrote under `out/`, as paths from your folder.

Done when every end, loop round (twice, exit, bound when it has one, repeat through a person) and person's decline of the model is covered by a path whose file exists and whose `expect` matches the index, every agent state has its rows, and a library with agent states has a `real-*` path.
