# Testing

## The static check (the default)

Transitions are deterministic, so `check.sh --static <work>` (`scripts/static.mjs`) proves without running anything what a path would show by running: which states and ends a sequence of events reaches, that the triggers can produce those events, and that the data each state reads is there. It prints the counts, then one line per finding (`ERROR` or `warn`, layer, kind, where, reason, a witness route), and keeps `logs/check/static.{txt,json}`. It exits 1 only on certain errors.

1. **Validate --strict**: every validate error and warning (`VALID`), an error.
2. **Reachability with witnesses** (`scripts/witness.mjs`, `REACH`): every state and every end of every process with a shortest event sequence reaching it (`--witness` prints one line each; a child's starts with its parent's witness to the spawning state). `END UNREACHED` (an end the chart declares that no sequence reaches, an error), `CHILD END` (a child end a parent tests and the child never sends, an error), `UNREACHABLE`, `DEAD END` (a state no event leaves to an end), `NO EXIT` (warnings).
3. **Triggers** (`scripts/cases.mjs` as layer 2 runs it, `RULE`): every event a table leaf's transitions need is produced by some input its schemas allow (`NO CASE`, an error: tried once more with the data the state's witness route leaves, the library's stand-in rows and path answers as samples; when the route's own data cannot be built, a warning), the same input twice gives the same result (`NONDET`), no rule reads the clock (`IMPURE`), plus `GAP`, `DECLINE`, `ENUM`, `SET FAILS`, `unreached` (warnings). An agent state's events are its agent's `event` output: `AGENT EVENT` when a needed event's claim is outside the enum (an error) or the enum lists a value no rule accepts as a claim (a warning). A state or end reached only through an event no input produces is then `UNREACHABLE` (an end: `END UNREACHED`, an error).
4. **Data flow along routes** (`scripts/dataflow.mjs`, `DATA`), a must-define analysis over the configuration graph (composites flattened, loops to a fixpoint, a child's shared exports written when the join leaves): `READ BEFORE WRITE <state> <cell> (route: <witness>)` when no route writes the cell first and it is no parameter, import or default (an error), or when some routes do not (a warning, quiet when the read is guarded: a `required: false` input, `has(vars.x)`, `"p" in files`); `MISSING OUTPUT` a required output a table leaf leaves unwritten (an error); `UNCHANGED OUTPUT` an agent leaf whose required `event` must change on its first visit while the agent before it left the very claim it needs (an error: the engine fails the visit, `declared outputs did not change`; mark it `"required": false`), or another required output written before it (a warning); `COMPOSITE OUTPUT`, `SCHEMA CONFLICT` (warnings).

`--smoke` adds one run: a path file to the root's main end built in code from the covering route (form answers and stand-in rows from the schemas, the smallest values that take the route's events), written to `logs/check/smoke.path.json` and run once through `check.sh` in a copy (`.home/_smoke`). A leaf whose events come from trigger code has no table to solve: the smoke run then says "not generated" and where.

`--paths` generates the paths themselves, solved the same way: for the root, one per end the witnesses reach (declines and refusals included, the engine's `failed`, `timedOut`, `childFailed`, `checkFailed` not), then one per loop through a person taken once (a send-back or re-ask, then the accepting answer), then one per decision branch (each event of a table leaf with several) no earlier path takes. Each goes to `paths/gen-<end>.json` (`gen-<end>-<n>.json` when several end there), marked `"generated": true` with a `"hash"` of its content; a later run replaces only a `gen-*` file still marked and unchanged, while one without the mark or edited since is a hand path and stays (its name too: new paths take the next free `gen-<end>-<n>`; to adopt a generated path, edit it or drop the mark), its stand-in rows into `scripted/standins.gen.json` (never edit it; `lib/standins.ts` plays it before `standins.json`) with `"when": { "path": { "matches": "^(gen-…)$" } }`, so hand paths never play them and hand rows are never changed. Start parameters come from the library first, in file order (`fixtures/smoke-params.json`, `cases.json` `_params`, then each hand path's `params` and the `vars` of `cases.json` rows that name start parameters, the one whose route shares most with the target first), then the defaults, then each one a rule reads at each value its schema and the rules' literals allow (written as the path's `params`). A route a step refuses is not given up: the search tries the other events into the refused state, and every covering route to the target. An agent leaf's `cases.json` rows (their `outputs`, else the `vars` it declares as outputs, and `files`) are output samples after its stand-in rows. The clock is a fixed instant and earlier generated files and rows are no samples, so the same library gives byte-identical files. The paths run once in a copy (`.home/_paths`, every agent state playing its stand-in rows), 2 at a time, `CHECK_LIMIT=30`; the report has a `PASS`/`FAIL` line per path and `not generated (<reason>)` for each end, loop or branch it cannot solve: a timer's event, an input no schema allows. A `FAIL` there is a run the static layers did not foresee: read it before the library's own paths.

End-to-end paths are optional. Write one only for what the static check cannot see: a `real-*` path for an agent, a file's content an outcome promises, a fixture's behaviour.

## Path files

A path file (`example/paths/`: `sendback-long` route, visits, forms, files; `retitle-withdrawn` a decline, vars; `unconfirmed` params) holds `process` (the root), `expect` (the event it ends on, engine events counted), optional `params` (start parameters: `{ "repo": "$FIXTURES/repo" }`) and `answers`, played in order, each to the next open request with that ask id: `{ "request", "value" }`, or `{ "request", "decline": "<reason>" }`.

## Checks

All optional, checked after the end; the end of `logs/check/<path>.txt` prints `route:`, `visits:`, `children:`, `vars:` to copy from.

- `route`: steps in order, others may come between. `"Committee"`: entered (again after the previous item: a state sending work back to itself counts each time); `"Chair:sendBack"`: Chair active when `sendBack` left it; `"!Committee"`, `"!Chair:decline"`: never; `"root.1/Review:fix"`: in a child.
- `visits`: entries into a state at any depth of the root's chart (`0`: never; a child's: `root.1/Check`). Pin a looping state on every path ending like one where it loops.
- `children`: spawns per process.
- `files`: a root file, `shared/<path>`, `root.1/<path>`, `fixtures/<path>`, containing a text or each of several; `""`: written; `"!draft.md": ""`: never written. A text matches anywhere; one starting with `!` must be absent. Anchor a heading on its line with a newline (`"\n# Why"`, also matching the first line; `"# Why"` would match `## Why`); `"!\n# Why"` checks it is absent. Check what the outcome promises and the inputs drive, not the stand-in's wording, as the run left the file.
- `forms`: an opened form by ask id (`"abstract#2"`: the second), whose message or pre-filled value contains a text the chart's message does not hold; `"!text"`: opened without it (`"abstract#1": "!Give the talk a title."`), the `!` on the text, never the key.
- `vars`: a root variable at the end, by dotted path, equal as JSON (on a `real-*` path, never a stand-in's value).

**Tell paths apart.** Two paths ending on one event by different ways each need a check the other fails, or `check.sh` prints `AMBIGUOUS`: name the inner state making the difference; paths of one route with other data assert results with `vars` or `files` only they pass; a path whose route is part of a loop path's uses `visits` plus a refused step (`!Manager:sendBack`). Leave out what the end implies. A path reaching a state whose outcome names a file checks that file's required parts; every route into an end checks what the source requires of it.

## What is proved without a run (the layers)

`check.sh <work>` (the run of the paths) proves two things before any path runs, and stops with `LAYERS FAILED` on a finding (one line each: layer, kind, leaf, reason, the case):

1. **Routes** (`scripts/routes.mjs`, `check.sh --routes <work>`): the charts walked over state keys alone. Every state is reachable, every exit leads somewhere (`UNREACHABLE`, `DEAD END`, `NO EXIT`, `CHILD END`), the covering routes up to each loop's bound, each path's trace replayed against the chart (`REPLAY`, after the paths), and the `state:event` pairs no trace takes (`unproved`, a note).
2. **Rules** (`scripts/cases.mjs`, `check.sh --cases <work>`): each table leaf evaluated by the engine over cases built from its rules' literals, enums and bounds (±1), the stand-in rows, the traces and the paths' parameters, plus `processes/cases.json`. It reports an event no case produces (`NO CASE`), an input no rule takes and no re-ask catches (`GAP`), a form decline no rule takes, which the engine would ask again (`DECLINE`), two evaluations of one case that differ (`NONDET`), a rule reading the clock or the visit (`IMPURE`), a value outside an output's enum (`ENUM`), a `set` that fails (`SET FAILS`); a rule no case reaches is a warning (`unreached`).
3. **Agents** vary run to run: only `real-*` paths measure them.

A rule reading several inputs together (`forms.head.value.days <= vars.balance`) gets `NO CASE … give a case in processes/cases.json`: give one, keyed by leaf (`"HeadApproval"` or `"Leave/HeadApproval"`), each case naming only what it sets:

```json
{ "HeadApproval": [{ "name": "within the balance", "forms": { "head": { "status": "answered", "value": { "days": 3 } } }, "vars": { "balance": 10 }, "expect": "approved" }] }
```

`expect` is the event, `"wait"` or `"reask"`; `_params` sets start parameters. `check.sh --paths-needed <work>` (`scripts/paths-needed.mjs`) lists the **data-flow crossings**: a variable, file or spawn parameter one state writes and a later one reads; each needs some path whose checks see the value where it is used, or it prints `NEEDED`; it also says which paths it would keep (a happy path per process, the `real-*` paths, then the fewest covering the crossings).

## Paths to write

Optional, and only what the static check and the layers cannot prove, one path serving several rules where it shows each: at most the one generated smoke run in place of a happy path; a path checking each `NEEDED` crossing; every event an expert's answer decided; the repeat of each loop through a person (the same question twice, the work back unchanged); a `childFailed` path for a spawned child; the `real-*` paths; then the branch files' paths. Declines, bounds, send-backs and re-asks need no path: the covering routes reach them and the cases make each rule hold.
- Each branch of a "done when" with alternatives, by that branch's own mark; a variant the source treats differently shows the difference on one path.
- Data gathered across rounds: a two-round path pins the first round's rows.

A path whose agent state finds no stand-in row ends at once: `NOT ENDED <path> (… no stand-in row: <State> (visit, reason; inputs …))`; add the row those inputs need. `fixtures/bin/` is first on the run's PATH and its files are made executable. While writing paths, run one or two at a time with a short `CHECK_LIMIT` (30).

Set `FSM_CLI` when running a copy of `check.sh` from elsewhere.
