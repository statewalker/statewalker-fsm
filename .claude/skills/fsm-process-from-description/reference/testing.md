# Testing every path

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

`check.sh <work>` proves two things before any path runs, and stops with `LAYERS FAILED` on a finding (one line each: layer, kind, leaf, reason, the case):

1. **Routes** (`scripts/routes.mjs`, `check.sh --routes <work>`): the charts walked over state keys alone. Every state is reachable, every exit leads somewhere (`UNREACHABLE`, `DEAD END`, `NO EXIT`, `CHILD END`), the covering routes up to each loop's bound, each path's trace replayed against the chart (`REPLAY`, after the paths), and the `state:event` pairs no trace takes (`unproved`, a note).
2. **Rules** (`scripts/cases.mjs`, `check.sh --cases <work>`): each table leaf evaluated by the engine over cases built from its rules' literals, enums and bounds (±1), the stand-in rows, the traces and the paths' parameters, plus `processes/cases.json`. It reports an event no case produces (`NO CASE`), an input no rule takes and no re-ask catches (`GAP`), a form decline no rule takes, which the engine would ask again (`DECLINE`), two evaluations of one case that differ (`NONDET`), a rule reading the clock or the visit (`IMPURE`), a value outside an output's enum (`ENUM`), a `set` that fails (`SET FAILS`); a rule no case reaches is a warning (`unreached`).
3. **Agents** vary run to run: only `real-*` paths measure them.

A rule reading several inputs together (`forms.head.value.days <= vars.balance`) gets `NO CASE … give a case in processes/cases.json`: give one, keyed by leaf (`"HeadApproval"` or `"Leave/HeadApproval"`), each case naming only what it sets:

```json
{ "HeadApproval": [{ "name": "within the balance", "forms": { "head": { "status": "answered", "value": { "days": 3 } } }, "vars": { "balance": 10 }, "expect": "approved" }] }
```

`expect` is the event, `"wait"` or `"reask"`; `_params` sets start parameters. `check.sh --paths-needed <work>` (`scripts/paths-needed.mjs`) lists the **data-flow crossings**: a variable, file or spawn parameter one state writes and a later one reads; each needs some path whose checks see the value where it is used, or it prints `NEEDED`; it also says which paths it would keep (a happy path per process, the `real-*` paths, then the fewest covering the crossings).

## Paths to write

Only what the layers cannot prove, one path serving several rules where it shows each: a happy path per root; a path checking each `NEEDED` crossing; every event an expert's answer decided; the repeat of each loop through a person (the same question twice, the work back unchanged); a `childFailed` path for a spawned child; the `real-*` paths; then the branch files' paths. Declines, bounds, send-backs and re-asks need no path: the covering routes reach them and the cases make each rule hold.
- Each branch of a "done when" with alternatives, by that branch's own mark; a variant the source treats differently shows the difference on one path.
- Data gathered across rounds: a two-round path pins the first round's rows.

A path whose agent state finds no stand-in row ends at once: `NOT ENDED <path> (… no stand-in row: <State> (visit, reason; inputs …))`; add the row those inputs need. `fixtures/bin/` is first on the run's PATH and its files are made executable. While writing paths, run one or two at a time with a short `CHECK_LIMIT` (30).

Set `FSM_CLI` when running a copy of `check.sh` from elsewhere.
