## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true, and this process, whose description says your part of that outcome. Ask questions and write files only for your part; leave the other children's parts, and what your part leaves to another stage, to them. On a later round, `previous` (shown above, also in `previous.json`) holds your last result and why you run again (`reason`): change only what the answers or that reason require.

Write the **path files** that run the library in `out/processes/` to every end, the **fixtures** (fakes of outside systems) they use, and the **stand-ins' rows**: what each agent state does on each path, as data the fixed player plays.

Read the charts in `out/processes/<Name>/process.fsm.json` (states, events, form ids under `asks`, ends), `model/model.json` (ends, loops, person's states, outside systems with their fakes) and `source.md`. `skillDir` and `fsmCli` are in your inputs, `reason` above. Your models, read with Bash (`cat`, `ls`): `<skillDir>/example/paths/*.json`, `<skillDir>/example/fixtures/`. The charts' events tables decide the routes (the library has no code), so your rows and answers must make the tables' rules hold (read each rule's `when`); `out/logs/residue.json` lists the departures, each with the reading its table keeps. A `reason` names what failed last time: fix that path.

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

## What is proved without a run, and what you write

Layers 1 and 2 of the check prove the routes and the rules with no run: every state reachable, every exit routed, every loop and its bound, every send-back of an agent state (its `rounds`) and every decline (layer 1, a walk of the chart's keys), and every table rule over cases generated from its literals, bounds and enums: a blank or invalid answer re-asked, a decline taken, no input left unmatched (layer 2). `model/brief.md` lists them under "Proved without a run" (the covering routes, from `out/logs/check/routes.json`) and "Data-flow crossings" (from `out/logs/check/paths-needed.json`: each variable, file and spawn parameter one state writes and a later one reads, with the paths that already check it). So write **no** path for a loop's rounds, a bound, an agent's send-back, a decline or a re-ask: they are proved. Write only:

1. **One plain happy path**: the main end, every form answered once and validly, no loop, no send-back, no decline. It checks what the outcome promises (`files`, `vars`, `forms`).
2. **A data-flow path for each crossing** the brief lists as `NEEDED`: a path through the writer and the reader whose checks see the value where it is used: `vars` on the variable, `files` on the file or on a file the reader writes, `forms` (`"<ask>#<n>"`) on a form whose message shows it, or, for a spawn parameter, a check in the child (`root.1/<path>`, `root.1/<ask>`). One path covers as many crossings as its route passes; the happy path usually covers most. Name each crossing a path covers in its index entry's `crossings`.
3. **The cases code cannot derive**, in `out/processes/cases.json`: a rule that reads several inputs together (a list of ids matched against another, a count against a parameter) gets no generated case that makes it hold; the brief lists them under "Cases to write" (`RULE NO CASE … give a case in processes/cases.json`). For each, one case that makes the rule hold and, when it can fail on a mismatch, one that does not:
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
   A leaf by its key (or `<Process>/<Leaf>`); `vars`, `files` (path to text), `forms` (`status`, `value`), `children` (`[{ "status": "done", "end": "<event>" }]`), `visit`; `expect` an event, `reask` (a form asked again), `revise` (an agent sent back) or `WAIT`. Add it to `written`.
4. **Every event an expert's answer decided** (`answer` on its row of `model/events.json`, or the decline an answer `states:decline-after:<State>` or `gap:decline-after-approval:<State>` settled): some path's route takes it, `"<State>:<event>"`, with the data that decides it.
5. **A loop through a person** (a person's state sends the work back or does it again): its **repeat**, the data the route cannot show: the reviewer asks the same question twice and the work comes back **unchanged** the second time. When a person edits the work (a form whose `defaults` pre-fill it from `vars`), that answer resubmits exactly the pre-filled values, and the route goes on to the reviewer's next form, or to the run's end: no `<State>:reask` on the edit state. `visits` pinned for the reviewer's and the edit state, `answers` holding exactly one answer per visit of each form state (no spare answer), and `forms` checks the reviewer's next form (what it shows of the unchanged work). Never add an answer to get past a re-ask: when the chart asks the unchanged answer again, the chart is at fault, so return `chartFault`. It covers `loop:<item>:repeat`.
6. A `failed` route through an input the real agent reads (a parameter naming a missing resource, `"$FIXTURES/missing"`); a child's `childFailed` the same way: the data that makes it fail.
7. When the library has agent states, the **real-*** paths (`out/paths/real-<name>.json`), run only with the real agent: one straight path to the main end, and one through an agent loop (a send-back or a question round) when the library has one; realistic parameters, checks on what the outcome promises (never a stand-in's wording or value, never an exact visit count), and answers that tolerate extra rounds: in each loop a person drives, give one answer more than the scripted path needs (a real agent may ask a second round).

A spawned child's agent calls see the spawning state through the engine (its description and outcome); a child takes as parameters its item, what its agents need of the parent's data (the question, the subject: every input its agents' prompts read is declared by its root), and, on a redo, its previous result and the reason.

**Path hygiene**: give only answers some form of the path asks (an answer no form asks is never played, and the check refuses it); each path checks what it is for and loops only as often as that needs; two paths ending on one event need a check the other fails (an inner state, or a `vars`/`files` value only one reaches).

## Stand-ins: `out/processes/<Name>/scripted/standins.json`

One list of rows per agent state (every leaf with an `agent` block); the fixed player (`lib/standins.ts`, written for you) plays the first row that applies:

```json
{ "Draft": [
  { "when": { "reason": { "contains": "delivery" } }, "files": { "proposal.md": "# Proposal\n\n## Risks\n\n- Late.\n" }, "outputs": { "event": "drafted", "amount": 1240, "risks": ["Late."] } },
  { "when": { "request": { "contains": "monitors" } }, "attempt": 1, "files": { "proposal.md": "# Proposal\n" }, "outputs": { "event": "drafted", "amount": 1150, "risks": [] } },
  { "ask": [{ "message": "Which budget?" }], "outputs": { "event": "drafted", "budget": "{{ask.0.value.text}}", "amount": 1150, "risks": ["Late."] } }
] }
```

- `when` (all must hold): an input variable's name, `reason` (how the previous visit ended: a send-back's or a person's comment), `file:<path>` (a run file); each a value (equal), `{ "contains": "…" }`, `{ "matches": "<regex>" }` or `{ "absent": true }`. `attempt`: the visit number (1, then 2 after a send-back). A row with no `when` and no `attempt` is the fallback: put it last, and never give one to a state whose result picks a branch (each path's row is chosen by what that path gives).
- `files` the files the real agent writes, `outputs` the variables it returns (`event` one of the table's events); a row that should be sent back (a missing heading, an empty list) is how a path drives a send-back loop. `ask`: questions the agent puts to a person mid-turn, answered by the path as `agent-ask-1`…; `"{{ask.0.value.<field>}}"`, `"{{inputs.<name>}}"`, `"{{reason}}"`, `"{{visit}}"` fill strings. `fail`: the agent could not work (a missing resource): the visit fails.
- Decide only from what the real agent also gets; every row a path relies on is reached by that path's inputs and answers. Key rows on inputs (`when` on a variable, the state's own or one an ancestor or the root declares, as the prompt's "Where this state sits" shows it; `reason`; a file), never on a path's name (`path`). The rows are also layer 2's cases: the check evaluates each agent state's table on every row's outputs and files, so a row must give what the rule of its event reads.

## Fixtures: `out/fixtures/`

Repositories, trackers, folders and linked documents a parameter names. `fixtures/setup.sh` builds what cannot be written as files (`git init`, commits with fixed dates); `fixtures/bin/<tool>` is first on the run's `PATH`, a one-line wrapper running a script under `fixtures/.server/` that keeps its state and logs each call to `.server/log.jsonl`. Parameters name only the visible world (`$FIXTURES/repo`), never `.server/`. A skill an agent state uses (its `agent.tools` has `Skill`, or its prompt names one) gets a stub at the path its prompt reads when the Skill tool does not know the skill: `out/fixtures/<folder>/.claude/skills/<name>/SKILL.md`, `<folder>` the one the parameter the prompt names gives (`$FIXTURES/repo`). The agent runs in a copy of the run's files, so the Skill tool never loads a fixture's `.claude/skills/`: the prompt's Read is how the stub is found.

## The index: `model/paths.json`

```json
{ "paths": [
  { "file": "out/paths/happy.json", "expect": "published", "covers": ["published"], "crossings": ["Root: var verdict", "Root: file draft.md"] },
  { "file": "out/paths/same-question.json", "expect": "published", "covers": ["loop:I5:repeat"] }
] }
```

A `real-*` path is indexed too, with `"real": true`. `covers` names the end it reaches and `loop:<item>:repeat` for a repeat; `crossings` the brief's crossings (as it names them: `<Process>: var <name>`, `<Process>: file <path>`, `<Process>: parameter <name> of <Child>`) whose value the path checks where it is used. A `NEEDED` crossing no scripted path can check (an agent's own reading, nothing it shows) goes in `untaken` with the reason: `{ "crossing": "<as named>", "reason": "..." }`.

## What the check does (read none of its scripts)

`check.sh` validates and builds `out/processes`, then runs each path: the run starts the path's `process` with its `params` (`$FIXTURES` replaced by the run's copy of `out/fixtures/`), answers each open form with the next answer whose `request` names it, plays agent states from `standins.json` (the first row that applies), and stops at the run's end, or when a form is open with no answer left (`NOT ENDED`). Then it compares the run's trace with the path: `expect` is the end event; `route` items (`State` entered, `State:event` sent from it, `<instance>/State:event` in a child such as `root.1`) must happen in that order, other steps between them allowed, and `!State` / `!State:event` never happen; every state named must exist; `visits` counts exactly; `children` counts spawned children by process; `files` per path: a string or list each contained, `!text` not contained, `"!<path>": ""` absent; `forms` `<ask>` or `<ask>#<n>` (`<instance>/` before it for a child): some opening's (or the n-th's) message or default contains each string, `!text` none; `vars` (dotted names) equal at the end; a code error in any state fails the path. Two paths whose traces each pass the other's checks are `AMBIGUOUS`. Its lines: `PASS`, `FAIL <name> (<mismatch>; …)`, `REFUSED` (an answer the form's schema refuses), `NOT ENDED` (with the open form, or an answered form no rule took). Do not read the engine's source, `check.sh`, `trace.mjs` or `lib/standins.ts`: this section and the stand-ins' below are what they do. `model/brief.md` lists the model's ends, loops and person states and every chart's states, events, rules, asks and outputs: read it first, and `model/model.json` or a chart only for a detail it lacks.

**Running them**: run only the paths you wrote or changed, one or two per call, with a short limit (`CHECK_LIMIT=30 FSM_CLI=<fsmCli> bash <skillDir>/scripts/check.sh out <name> [<name>]`, `out/` being a work folder), never every path: the parent's Verify runs them all next (fz8d/s5: calls of all paths at the default limit stalled the stage for 19 minutes). A path whose agent state finds no stand-in row ends at once as `NOT ENDED … no stand-in row: <state> (… inputs …)`: add the row its inputs need, never a longer limit. Files you put in `out/fixtures/bin/` are on the run's PATH and made executable. Your folder holds what the check needs (the charts and the stand-in player; the library has no code): run it there as it is, never on code you wrote.

**A chart fault**: when a path fails because of the chart (a route, a rule, a declared output; a run `NOT ENDED ... waits on nothing: <state>`, whose leaf opens no form and no rule of it holds), not your rows or answers, do not work around it in your rows. Prove the change on a copy of `out/` under `.scratch/` if you can, and return `chartFault`: `{ "paths": [<failing path names>], "reason": "<what in which chart fails, naming the state>", "fix": "<the chart change that made them pass>" }`. The parent sends it to the chart's stage before running every path; keep the paths that need the fixed chart as they are.

**A later round after a chart change**: a reason naming the states the chart changed asks you to rerun and fix only the paths through those states; keep the others and their rows unchanged.

Return the variable `written`: every file you wrote under `out/`, as paths from your folder (with `chartFault` when you found one).

Done when the happy path, a path or an `untaken` reason for every `NEEDED` crossing, a case in `out/processes/cases.json` for every rule the brief lists under "Cases to write", every event an answer decided and the repeat of each loop through a person are written, each path's file existing and its `expect` matching the index, every agent state has its rows, and a library with agent states has a `real-*` path.
