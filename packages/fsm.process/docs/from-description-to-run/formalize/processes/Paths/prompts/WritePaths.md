## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true, and this process, whose description says your part of that outcome. Ask questions and write files only for your part; leave the other children's parts, and what your part leaves to another stage, to them. On a later round, `previous` (shown above, also in `previous.json`) holds your last result and why you run again (`reason`): change only what the answers or that reason require.

Write the **path files** that run the library in `out/processes/` to every end, the **fixtures** (fakes of outside systems) they use, and the **stand-ins' rows**: what each agent state does on each path, as data the fixed player plays.

Read the charts in `out/processes/<Name>/process.fsm.json` (states, events, form ids under `asks`, ends), `model/model.json` (ends, loops, person's states, outside systems with their fakes) and `source.md`. `skillDir` and `fsmCli` are in your inputs, `reason` above. Your models, read with Bash (`cat`, `ls`): `<skillDir>/example/paths/*.json`, `<skillDir>/example/fixtures/`. In tables style the charts' events tables decide the routes, so your rows and answers must make the tables' rules hold (read each rule's `when`); the code stage, when the residue has a stand-in, runs after you from your files. `out/logs/residue.json` lists the leaves with code: a leaf of kind `standin` gets a coded stand-in, not rows; its fakes come from your `out/fixtures/`, so write there everything it will read. In code style the Code stage ran **before** you: its triggers and handlers are in your folder (`out/processes/<Name>/triggers/`, `handlers/main/`), and they decide the routes (see "Style `code`" below). A `reason` names what failed last time: fix that path.

Commands you run keep their temporary files and copies in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`, and a `rm -rf` there can wipe theirs.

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

Write as few paths as cover the list: each path covers what only it can (two paths that differ only in their data are one path), and every path's checks tell it from the others.

1. Every end, with what the source requires there.
2. Every loop of the model: one path looping twice (`visits` ≥ 2), one reaching its bound (`visits` pinned) when it has one, one leaving normally after a round. A loop with no bound (`bound: null`, a person leaves it) gets no bound path.
3. A loop through a person (a person's state sends the work back or does it again): its twice path is the **repeat**: the reviewer asks the same question twice and the work comes back **unchanged** the second time. When a person edits the work (a form whose `defaults` pre-fill it from `vars`), that answer resubmits exactly the pre-filled values (the values of the earlier answer they came from), and the route goes on to the reviewer's next form, or to the run's end: no `<State>:reask` on the edit state. `visits` pinned for the reviewer's and the edit state, `answers` holding exactly one answer per visit of each form state (no spare answer), and `forms` checks the reviewer's next form (what it shows of the unchanged work), then the run leaves the loop. Never add an answer to get past a re-ask: when the chart asks the unchanged answer again, the chart is at fault (a condition the source does not state), so return `chartFault`. One path, covering `loop:<item>:twice` and `loop:<item>:repeat`.
4. A form whose rule tests a field's value (`trim(forms.fill.value.item) != ""`, a size, a range): one path answers it blank or invalid first, then validly; its route has `"<State>:reask"` and `visits` `{ "<State>": 2 }`, and `forms` (`"<ask>#2"`) checks the re-asked form shows the rule's `message`. No rule takes that answer: the engine asks the form again (`reask`).
5. Person's declines are **not yours**: this stage writes `decline-*` from the chart (one per distinct end the root's declines lead to). Write a decline path only for a decline the chart routes through work (not straight to an end or a funnel leaf whose one rule is `"true"`), or one in a child process.
6. A `failed` route through an input the real agent reads (a parameter naming a missing resource, `"$FIXTURES/missing"`); a child's `childFailed` the same way.
7. Each branch of a "done when" with alternatives; each outside system's partial effect when a check after it fails.
8. Every event an expert's answer decided (`answer` on its row of `model/events.json`, or the decline an answer `states:decline-after:<State>` or `gap:decline-after-approval:<State>` settled): some path's route takes it, `"<State>:<event>"`. A decline among them is generated for you when a path of yours answers the forms before it.

The engine's `rounds` (an agent's malformed answer sent back, `max` times then `onExhausted`) need no path of yours: after you, this stage writes `sendback-<state>` (with `visits` pinned) once per distinct shape of checked agent state and one `bound-<state>` per process, from the first path through the state, with their own stand-in rows. Its row for each is every required output empty of its type and the files empty, claiming the first rule that checks evidence. Write the send-backs only a source names (a real state of the item, a person's comment), never a `bound-*`, `sendback-*` or `decline-*` path; when such a generated path fails because that empty answer passes the rule or breaks a schema, write its row yourself, `"when": { "path": "bound-<state>" }` (or `sendback-<state>`): outputs the schemas allow and the success rule refuses.

9. When the library has agent states, the **real-*** paths (`out/paths/real-<name>.json`), run only with the real agent: one straight path to the main end, and one through an agent loop (a send-back or a question round) when the library has one; realistic parameters, checks on what the outcome promises (never a stand-in's wording or value, never an exact visit count), and answers that tolerate extra rounds: in each loop a person drives, give one answer more than the scripted path needs (a real agent may ask a second round).

A spawned child's agent calls see the spawning state through the engine (its description and outcome); a child takes as parameters only its item and, on a redo, its previous result and the reason: one path pins a child's part through its files (`root.1/<path>`) or the parent's `vars`.

**Every event a person can take**: each event a form's answer or decline sends (a rule whose `when` reads `forms.*`) is in some path's `route`, the re-asked answer included (a finance reviewer's invalid answer, a requester's `rejected`). When no scripted path can take one, add `{ "pair": "<Process>/<State>:<event>", "reason": "..." }` to `untaken` in `model/paths.json`; the report lists it with that reason.

**One path per expectation, at the least loop count**: each path checks what it is for and loops only as often as that needs (twice for a loop's twice, its bound for the bound, once elsewhere). Give only answers some form of the path asks (an answer no form asks is never played, and the check refuses it). When the library spawns children, one path ends a child on `failed` (item 6) and checks the parent's `childFailed`.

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
- Decide only from what the real agent also gets; every row a path relies on is reached by that path's inputs and answers. Key rows on inputs (`when` on a variable, the state's own or one an ancestor or the root declares, as the prompt's "Where this state sits" shows it; `reason`; a file), never on a path's name (`path`): the generated paths reuse your paths' answers under their own names, so a row keyed on a path name does not play there. `path` is only for a generated path's own row.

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

A `real-*` path is indexed too, with `"real": true`. `covers` names each end (by name), each loop as `loop:<loop item>:twice` (`loop:<item>:repeat` for a loop through a person: the one path covers both), `loop:<item>:bound` (only a loop with a bound), `loop:<item>:exit`, and a decline you write as `decline:<state id>` (the generated `decline-*` paths cover the others).

## What the check does (read none of its scripts)

`check.sh` validates and builds `out/processes`, then runs each path: the run starts the path's `process` with its `params` (`$FIXTURES` replaced by the run's copy of `out/fixtures/`), answers each open form with the next answer whose `request` names it, plays agent states from `standins.json` (the first row that applies), and stops at the run's end, or when a form is open with no answer left (`NOT ENDED`). Then it compares the run's trace with the path: `expect` is the end event; `route` items (`State` entered, `State:event` sent from it, `<instance>/State:event` in a child such as `root.1`) must happen in that order, other steps between them allowed, and `!State` / `!State:event` never happen; every state named must exist; `visits` counts exactly; `children` counts spawned children by process; `files` per path: a string or list each contained, `!text` not contained, `"!<path>": ""` absent; `forms` `<ask>` or `<ask>#<n>` (`<instance>/` before it for a child): some opening's (or the n-th's) message or default contains each string, `!text` none; `vars` (dotted names) equal at the end; a code error in any state fails the path. Two paths whose traces each pass the other's checks are `AMBIGUOUS`. Its lines: `PASS`, `FAIL <name> (<mismatch>; …)`, `REFUSED` (an answer the form's schema refuses), `NOT ENDED` (with the open form, or an answered form no rule took). Do not read the engine's source, `check.sh`, `trace.mjs` or `lib/standins.ts`: this section and the stand-ins' below are what they do. `model/brief.md` lists the model's ends, loops and person states and every chart's states, events, rules, asks and outputs: read it first, and `model/model.json` or a chart only for a detail it lacks.

**Running them**: run only the paths you wrote or changed, one call naming them (`FSM_CLI=<fsmCli> bash <skillDir>/scripts/check.sh out <name> <name>…`, `out/` being a work folder), never every path: the parent's Verify runs them all next. Your folder holds what the check needs (the charts, the stand-in player and, in code style, the code): run it there as it is, never on code you wrote.

**A chart fault**: when a path fails because of the chart (a route, a rule, a declared output), not your rows or answers, do not work around it in your rows. Prove the change on a copy of `out/` under `.scratch/` if you can, and return `chartFault`: `{ "paths": [<failing path names>], "reason": "<what in which chart fails, naming the state>", "fix": "<the chart change that made them pass>" }`. The parent sends it to the chart's stage before running every path; keep the paths that need the fixed chart as they are.

**A later round after a chart change**: a reason naming the states the chart changed asks you to rerun and fix only the paths through those states; keep the others and their rows unchanged.

**Style `code`** (`style` in your inputs): the charts have no events tables, so nothing is generated for you: write the decline paths (one per decline leading to a distinct end), one send-back path of the first agent state (its first visit malformed, visit 2) and one bound path (three malformed visits, `checkFailed`), and one path per form whose trigger refuses an invalid answer (its route has that form's self-loop event, `visits` 2). The Code stage ran before you: read the triggers (`out/processes/<Name>/triggers/`) for each leaf's events and the reasons its send-backs give, and key a send-back's stand-in row on that reason (`when: { reason: { contains: "Check:" } }`). Run `check.sh` only on your own new paths, against these files as they are; never write, stub or change a trigger or a handler. A path failing because of the code (a trigger never firing, a handler throwing) stays as the source says it should run: name it in your summary, and the parent's Verify sends the code back.

Return the variable `written`: every file you wrote under `out/`, as paths from your folder (with `chartFault` when you found one).

Done when every end, loop round (twice, exit, bound when it has one, repeat through a person, resubmitting the pre-filled values unchanged), form re-ask, event an answer decided and decline the chart does not route straight to an end is covered by a path whose file exists and whose `expect` matches the index, every agent state has its rows, and a library with agent states has a `real-*` path.
