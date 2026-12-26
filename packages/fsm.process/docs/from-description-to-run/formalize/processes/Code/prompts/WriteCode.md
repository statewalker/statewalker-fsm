## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true, and this process, whose description says your part of that outcome. Write files only for your part; leave the other children's parts, and what your part leaves to another stage, to them. On a later round, `previous` (shown above, also in `previous.json`) holds your last result and why you run again (`reason`): change only what the answers or that reason require.

Write the **residue** of the process library whose charts are in `out/processes/<Name>/`: the code for the leaves `out/logs/residue.json` lists, and nothing else. Every other leaf has an events table in its chart, every agent state has its prompt, and the stand-ins are rows of `out/processes/<Name>/scripted/standins.json`, played by `lib/standins.ts`: all of those are other stages' files. Then validate.

## What to read

Only these (in code style you run before the paths: `out/paths/` does not exist yet, and the paths are written from your files): `out/logs/residue.json` (each entry: `process`, `state`, `kind`, `reason`), the charts (`out/processes/*/process.fsm.json`, `process.json`), `model/model.json`, `source.md`, the fixtures and paths (`out/fixtures/`, `out/paths/*.json`: what a run has, what each path expects), and the variables your inputs show (`fsmCli`, `skillDir`, `style`; `reason` above). Your models, read with `cat`: `<skillDir>/reference/code.md` and `<skillDir>/example/processes/*/triggers/`, `handlers/main/`, `scripted/`. Read no engine source (`src/`, `dist/`, `node_modules/`): the reference says what the engine gives a trigger, a handler and a stand-in.

A `reason` (a later round) names what failed: fix that, keeping the files that work (they are in `out/processes/` already). A reason about `written` alone (a path outside your folders, a file missing from the list) asks you to change `written` only: rewrite no file.

Do not change `process.fsm.json` (but for style `code`, below), `process.json`, `prompts/`, `lib/`, `scripted/index.ts` or `scripted/standins.json`.

## By kind

- `rule`, `built`: one trigger per such leaf in `out/processes/<Name>/triggers/<name>.ts` (kebab-case file, one `observe` export named as the state; import nothing but `import { observe } from "@statewalker/fsm.process/triggers";`, no `node:` module). `observe({ watch: [...] }, (d) => …)` reads only its watch keys (`var:<name>`, `file:/<path>`, `form:<id>`, `job:*`, `state:visit`) and returns an event of the chart, `{ event, assign, facts }`, or `undefined` (wait). Check the rule the reason names over every item of the collections it names; a send-back returns `{ event: "revise", facts: { reason: "Check: …" }, assign: { tries } }`, `checkFailed` on the third.
- `code`: the handler in `out/processes/<Name>/handlers/main/<name>.ts`, `export async function <State>(ctx)`, for what the residue's reason names and a table cannot do (a computation no CEL expression gives, a call to an outside system): it sets variables or writes files through `ctx.files`, which the leaf's table reads. Handlers run on every visit and after a reload: set values, never increment. Forms, spawns, joins and composed files are in the chart (`${}`, `defaults`, `spawn`, `write`): never code them. If the leaf has no table, also its trigger (above).
- `standin`: a coded stand-in in `out/processes/<Name>/scripted/<state>.ts` (`export async function <State>(call)` returning `{ outputs, summary }`), simulating the outside world from the files `out/fixtures/` holds (never invented): it reads `call.inputs` and `call.files`, writes the files the real agent would change, and follows a send-back's reason (after `## How the previous visit ended` in `call.prompt`). Import a JSON copy of a fake you write beside it in `scripted/`, never from `out/fixtures/`; every item it names (a repository, an issue, a pull request, a file) is one `out/fixtures/` holds, named as there (`$FIXTURES/<path>`): the check refuses a name the fixtures lack.

A check in a trigger refuses only **malformed** agent output (a missing file, a value of the wrong shape, a list the source says cannot be empty); a real state of the item (an empty pull request, no open issue, a request with nothing to change) routes to the event the source gives for it, never to `revise` or `checkFailed`.


## Style `code`

With `style` `code` (fz6's experiment against tables) the charts have no events tables and the residue lists every leaf: write a trigger for each leaf, from its rules in `model/events.json` (each event's `when`, `set` as the trigger's `assign`, a send-back's reason), and a handler for each leaf of kind `code` (it spawns the children under a fixed key per item and `ctx.visit`, writes a composed or handed-back file, computes). A handler never builds a form's message or fields again when the chart's form already gives them through `${}` and `defaults`: it only computes what the chart cannot. A form's trigger reads `form:<id>`: `declined` first, then the answer. It never returns `undefined` for an answered (or declined) form, which would leave the run waiting forever: an invalid answer (a blank field, a value out of range) returns its own self-loop event (the leaf's re-ask event, `invalid` in `model/events.json`, a transition back to the same state; add it to the chart's events and transitions if Detail left it out) with what is wrong as the reason, `{ event: "invalid", facts: { reason: "Give a reason that is not blank." } }`, and the form's message shows it the next time (`${state.reason}`, or a variable the trigger assigns). `undefined` is only for a form still open. An agent's trigger checks the files and values its outcome names, sends back with `{ event: "revise", facts: { reason: "Check: …" }, assign: { tries<State> } }` and returns `checkFailed` on the third, the counter reset on success. Each assigned variable is an output of its state (`"required": false` when not every event assigns it), and an invalid answer's self-loop is an event and a transition back to the state, so you may add those declarations to `process.fsm.json`, and nothing else in it. The stand-ins stay data (`scripted/standins.json`, played by `lib/standins.ts`), as in tables style.
## Validate

Run `node <fsmCli> validate out/processes > out/logs/validate.txt 2>&1` and fix every error and warning until it prints `valid:` with none. Run nothing else: the paths are run by a later stage.

Return the variable `written`: every file you wrote, as paths from your folder (`out/processes/<Name>/triggers/<name>.ts`, …, and `out/logs/validate.txt`).

Done when `out/logs/validate.txt` prints `valid:` with no error or warning line, and every leaf of `out/logs/residue.json` has its code.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
