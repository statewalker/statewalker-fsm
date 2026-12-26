# Proving the library (v20: static first, one smoke run)

Transitions are deterministic, so a route need not be run to be known: what must be shown is that every state is reachable by a sequence of events from the start, and that each leaf's table really sends every event its transitions need, the same event from the same input. `check.sh <work>` proves both without a run, then runs one generated path to show the pieces fit. Write no path files by hand.

## What `check.sh <work>` does, in order

1. **Lint** (`mapping.mjs`, advice): every chart key in `MAPPING.md`; one fact per event (no " or ", no " and " before a second verb); an event the Cast gives to `(check)`, `(decision)`, `(handler)`, `(join)` or `(clock)` not worded as a role's act; each root end in `Goals`; one sender per (state, event).
2. **`validate --strict`** and **build** (certain: fix them).
3. **Layer 1, routes** (`routes.mjs`): every state reachable, every configuration with a way to an end, every event routed at its own level, a spawning state testing only ends its child reaches (`UNREACHABLE`, `DEAD END`, `NO EXIT`, `CHILD END`); the covering routes up to each loop's bound.
4. **Layer 2, rules** (`cases.mjs`): each table leaf evaluated by the engine over cases built from its rules' literals, enums and bounds (±1), the stand-in rows and `processes/cases.json`: an event no case produces (`NO CASE`), an input no rule takes and no re-ask catches (`GAP`), a form decline no rule takes (`DECLINE`), two evaluations of one case that differ (`NONDET`), a rule reading the clock or the visit (`IMPURE`), a value outside an output's enum (`ENUM`), a `set` that fails (`SET FAILS`); a rule no case reaches is a warning (`unreached`).
5. **Data flow** (`static.mjs`): every cell a leaf reads (its required `inputs`, the `vars.x` its forms, writes and spawn read) is written on every route into it, else `FLOW UNSET <leaf>: reads x, which the route A:ev → B:ev does not write before it`. Fix by writing it earlier on that route, making it a parameter, or making the input `"required": false` with the rule guarding it (`has(vars.x)`).
6. **Proof per end** (`logs/check/proof.md`): for each process and end, the shortest event sequence from the start, each step marked ✓ (a layer-2 case sends it), `engine` (the engine sends it) or ✗ (no case does). The line `proof: <P> n/m ends` must read every end.
7. **The smoke path** (`paths/smoke.json`, generated): the covering route of the root to a success end through the most states without a loop or a timer, its form answers taken from layer 2's cases for each step's event (a decision's case carried back to the form field its variable comes from), its parameters from `process.json` (default, else a value of the schema's type), its check the route. It is regenerated on each run while it holds `"generated": true`.
8. **The runs**: `paths/smoke.json` and any other path file (none, normally), each on a fresh home, then the sequence diagram (`logs/check/sequence.md`).

`check.sh --static <work>` does 1–7 with no build and no run (seconds). Output lines: `validate: ok; build: ok`, `routes: ok (…)`, `cases: ok (…)`, `dataflow: ok`, `proof: …`, `smoke: …`, then `PASS smoke (<end>)`, `FAIL`, `NOT ENDED` or `REFUSED` with the reason.

## When the smoke run goes elsewhere

- `REFUSED`: a generated answer breaks the form's schema; `NOT ENDED … no stand-in row`: add the row those inputs need (the message names the state, visit, reason and inputs); `FAIL (expected …, got …)`: the run took another branch than the route. Read `logs/check/smoke.txt` and `inspect`, then decide: a rule or stand-in is wrong (fix it: the next run regenerates the path), or the generator's guess is (a decision on data it could not trace): take the path over (delete `"generated"`, fix its `answers` or `params`, say so in `RESULT.md`).
- A required start parameter the generator filled with a placeholder (a repository path): take the path over and give `$FIXTURES/<fake>`.

## Rule cases

A rule reading several inputs together (`forms.head.value.days <= vars.balance`) gets `NO CASE … give a case in processes/cases.json`: give one, keyed by leaf (`"HeadApproval"` or `"Leave/HeadApproval"`), each case naming only what it sets:

```json
{ "HeadApproval": [{ "name": "within the balance", "forms": { "head": { "status": "answered", "value": { "days": 3 } } }, "vars": { "balance": 10 }, "expect": "approved" }] }
```

`expect` is the event, `"wait"` or `"reask"`; `_params` sets start parameters. Give a case also for every event an owner's answer decided and for each pair of sentences deciding one case differently (SKILL step 1): it pins the reading.

## A path file (smoke, real)

`{ "process", "expect", "params"?, "answers", "route"?, "visits"?, "files"?, "vars"? }`: `answers` played in order, each to the next open request with that ask id, `{ "request", "value" }` or `{ "request", "decline": "<reason>" }` (agent asks: `agent-ask-1`, …); `route` steps in order (`"State:event"`, `"!State"` never, `"root.1/State"` in a child); `files` a root file, `shared/<path>` or `fixtures/<path>` containing a text (`""`: written; `"!text"` absent); `vars` a root variable at the end. `"$FIXTURES"` becomes a fresh copy of `fixtures/` per run (its `setup.sh` run in it, `fixtures/bin/` first on `PATH`); `"$NOW+<ms>"` the epoch milliseconds at start.

Set `FSM_CLI` when running a copy of `check.sh` from outside a checkout. `CHECK_JOBS` paths run at once; `CHECK_LIMIT` seconds per path.
