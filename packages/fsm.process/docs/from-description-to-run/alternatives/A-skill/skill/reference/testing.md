# Proving the library (v23: static first, then generated paths)

Transitions are deterministic, so a route need not be run to be known: what must be shown is that every state is reachable by a sequence of events from the start, and that each leaf's table really sends every event its transitions need, the same event from the same input. `check.sh <work>` proves both without a run, then runs one generated path to show the pieces fit. Write no path files by hand.

## What `check.sh <work>` does, in order

1. **Lint** (`mapping.mjs`, advice): every chart key in `MAPPING.md`; one fact per event (no " or ", no " and " before a second verb); an event the Cast gives to `(check)`, `(decision)`, `(handler)`, `(join)` or `(clock)` not worded as a role's act; each root end in `Goals`; one sender per (state, event).
2. **`validate --strict`** and **build** (certain: fix them).
3. **Layer 1, routes** (`routes.mjs`): every state reachable, every configuration with a way to an end, every event routed at its own level, a spawning state testing only ends its child reaches (`UNREACHABLE`, `DEAD END`, `NO EXIT`, `CHILD END`); the covering routes up to each loop's bound.
4. **Layer 2, rules** (`cases.mjs`): each table leaf evaluated by the engine over cases built from its rules' literals, enums and bounds (±1), the stand-in rows and `processes/cases.json`: an event no case produces (`NO CASE`), an input no rule takes and no re-ask catches (`GAP`), a form decline no rule takes (`DECLINE`), two evaluations of one case that differ (`NONDET`), a rule reading the clock or the visit (`IMPURE`), a value outside an output's enum (`ENUM`), a `set` that fails (`SET FAILS`); a rule no case reaches is a warning (`unreached`).
5. **Data flow** (`static.mjs`): every cell a leaf reads (its required `inputs`, the `vars.x` its forms, writes and spawn read) is written on every route into it, else `FLOW UNSET <leaf>: reads x, which the route A:ev → B:ev does not write before it`. Fix by writing it earlier on that route, making it a parameter, or making the input `"required": false` with the rule guarding it (`has(vars.x)`).
6. **Proof per end** (`logs/check/proof.md`): for each process and end, the shortest event sequence from the start that **walks with the data**: each step's table, evaluated by the engine on a layer-2 case producing its event, with the variables earlier steps set (a rule's `set`, an agent's outputs, the parameters) in place of the case's own. A sequence no cases can walk (a `set` earlier on forbids a later rule) is not one a run can take: the end is marked `no route to it walks with the data`. Steps are marked ✓ (a case sends it) or `engine`. The line `proof: <P> n/m ends` must read every end.
7. **The smoke path** (`paths/smoke.json`, generated): the route of the root to a success end through the most states, with one send-back loop through a person when there is one and no timer, that walks with the data (the route walk of step 6), its form answers taken from layer 2's cases for each step's event (a decision's case carried back to the form field its variable comes from), its parameters from `process.json` (default, else a value of the schema's type), its check the route. It is regenerated on each run while it holds `"generated": true`.
8. **Generated paths per end** (v21, all by code, so every end the source names is run, not only proved): the shared generator (`scripts/shared/`, the shared skill's `check.sh --static --paths`) writes `paths/gen-<end>[-<n>].json`, one per reachable end, person loop and decision branch it can build from the form schemas; `static.mjs` then writes `paths/walk-<end>.json` for each domain end of the root that neither the smoke nor a `gen-` path reaches, from the route `proof.md` walked (stand-in rows for agent states). Both are regenerated on every run; their stand-in rows go to `scripted/standins.gen.json` (gated to them), never into your `standins.json`. **Your own paths are `paths/own-<name>.json`**: no generator touches that name, and each counts as covering its end, so no walk path is made for it. Take a generated path over by copying it to `own-<name>.json`.
9. **The runs**: every path file except `real-*`, each on a fresh home, then the sequence diagram (`logs/check/sequence.md`).

The shared checker's whole output is `logs/check/shared-static.txt` (its ERROR lines are also printed). `check.sh --static <work>` does 1–7 with no build and no run (seconds). Output lines: `validate: ok; build: ok`, `routes: ok (…)`, `cases: ok (…)`, `dataflow: ok`, `proof: …`, `smoke: …`, then `PASS smoke (<end>)`, `FAIL`, `NOT ENDED` or `REFUSED` with the reason.

## When a generated path goes elsewhere

- `REFUSED`: a generated answer breaks the form's schema; `NOT ENDED … no stand-in row`: add the row those inputs need (the message names the state, visit, reason and inputs); `FAIL (expected …, got …)` or a route step `not found`: the run took another branch than the route. Read `logs/check/smoke.txt` and `inspect`, then decide: a rule or stand-in is wrong (fix it: the next run regenerates the path), or the generator's guess is (a decision on data it could not trace, an agent's value its stand-in row decides from inputs): take the path over (copy it to `paths/own-<name>.json`, delete `"generated"` and `"note"`, fix its `answers`, `params` or `route`); say which in `RESULT.md`. Never leave a failing path in `paths/`.
- A required start parameter the generator filled with a placeholder: take the path over (delete `"generated"` and `"note"`), give the value (`$FIXTURES/<fake>` for a repository), and say so in `RESULT.md`; the walk takes parameters from the route's cases, so a decision on a parameter usually gets the right value.

## What RESULT.md says about each end

A table: each end the source names and each loop, how it is shown (`smoke`, the real path, or `proof.md` only) and, for a proof-only one, why that is enough (its steps' cases, a rule case you added). A proof line marked "no route to it walks with the data" is either a real fault (a variable an earlier rule sets forbids the step: fix the chart) or the walker's limit (give a rule case in `processes/cases.json`, or contest it).

## Rule cases

A rule reading several inputs together (`forms.head.value.days <= vars.balance`) gets `NO CASE … give a case in processes/cases.json`: give one, keyed by leaf (`"HeadApproval"` or `"Leave/HeadApproval"`), each case naming only what it sets:

```json
{ "HeadApproval": [{ "name": "within the balance", "forms": { "head": { "status": "answered", "value": { "days": 3 } } }, "vars": { "balance": 10 }, "expect": "approved" }] }
```

`expect` is the event, `"wait"` or `"reask"`; an agent's outputs go in `"outputs"` (or `"vars"`), a parameter's value in `"vars"` too; a case also starts from the paths' parameters; `"_params": { "<Process>": { … } }` sets a process's start parameters (a child's required parameters, which the generated cases cannot take from the parent's spawn). Give a case also for every event an owner's answer decided and for each pair of sentences deciding one case differently (SKILL step 1): it pins the reading.

## A path file (smoke, real)

`{ "process", "expect", "params"?, "answers", "route"?, "visits"?, "files"?, "vars"? }`: `answers` played in order, each to the next open request with that ask id, `{ "request", "value" }` or `{ "request", "decline": "<reason>" }` (agent asks: `agent-ask-1`, …); `route` steps in order (`"State:event"`, `"!State"` never, `"root.1/State"` in a child); `files` a root file, `shared/<path>` or `fixtures/<path>` containing a text (`""`: written; `"!text"` absent); `vars` a root variable at the end. `"$FIXTURES"` becomes a fresh copy of `fixtures/` per run (its `setup.sh` run in it, `fixtures/bin/` first on `PATH`); `"$NOW+<ms>"` the epoch milliseconds at start.

Set `FSM_CLI` when running a copy of `check.sh` from outside a checkout. `CHECK_JOBS` paths run at once; `CHECK_LIMIT` seconds per path.
