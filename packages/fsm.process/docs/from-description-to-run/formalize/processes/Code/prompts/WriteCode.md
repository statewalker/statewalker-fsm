## Where you are

`context` (read it with `read_data`) places this work: `parent` is the state that spawned you, serving `goal`. Your work is one part of that state's outcome: `part` is what you own, `siblings` what the other children own. Ask questions and write files only for your own part; leave the siblings' parts, and what `part` leaves to another stage, to them. On a later round, read `previous` and change only what the answers or its `reason` require.

Write the **code** of the process library whose charts are in `out/processes/<Name>/`: one trigger per leaf, the handlers, the agent prompts and the scripted stand-ins. Then validate.

Read the charts, `model/model.json`, `model/events.json` and `source.md`. With `read_data`, read `fsmCli`, `skillDir` and `reason`. Your models, read with Bash (`cat`, `ls`): `<skillDir>/example/processes/*/triggers/`, `handlers/main/`, `prompts/`, `scripted/` and `$(dirname <fsmCli>)/../examples/processes/`. A `reason` (a later round) names what failed: fix that, keeping the files that work (they are in `out/processes/` already).

Do not change `process.fsm.json` or `process.json`.

## Triggers: `out/processes/<Name>/triggers/<name>.ts`

- Kebab-case file name, exporting only states, one `observe` per leaf named as the state; import nothing from the engine but `import { observe } from "@statewalker/fsm.process/triggers";`, and no `node:` module.
- `observe({ watch: [...] }, (d) => …)` reads only its watch keys: `form:<id>`, `var:<name>`, `file:/<path>`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit`, `state:enteredAt`; `d.get(key)`, `d.reached(ms)`.
- It returns an event name, `{ event, assign, facts }`, or `undefined` (wait). It runs once per visit after the handlers and the agent, then on every change of a watched key.
- Every string it returns is read as an event: keep other strings in constants; a helper returns problems as an array.
- A form's trigger: `declined` status first (the decline's event, `assign: { status }` naming the cause), then the answer. An agent's trigger checks every outcome fact later steps read; a wrong value goes back with `{ event: "revise", facts: { reason: "Check: …" }, assign: { tries } }`, `checkFailed` on the third (one counter per checked state, reset on success). Normalise what an agent typed (`String(v).replace(/["'\s]/g, "")`); parse JSON text once.
- Declare each assigned variable as an output of its state (`"required": false` when not every event assigns it), except on an agent state.

## Handlers: `out/processes/<Name>/handlers/main/<name>.ts`

- A person's step opens its form (`ctx.form(id, { message, default, display })`), showing the earlier work it judges; a re-ask shows the trigger's note or `ctx.previousReason`.
- A spawning handler gives each child its `context`: the parent's goal and the spawning state's description (a constant copied from the chart), the parent's inputs it needs as text, its part and its siblings' parts, and on a redo the reason and its previous result. The child's agent prompts open by saying to ask and write only within its part, and on a redo to change only what the reason requires.
- Handlers run on every visit and after a reload: set values, never increment; spawn under a fixed key per item and round (`ctx.visit`); write only through `ctx`. A file at a computed path is written by a handler from a variable.

## Prompts: `out/processes/<Name>/prompts/<State>.md`, one per agent state

A canovaccio: the inputs to read, the outputs that must exist (each outcome fact in a file or variable a trigger checks, never the agent's word that it is done) and the source's order, the work between left to the agent. The engine prepends description, outcome, inputs and outputs: hold only what the chart does not. Say what to do when an outside resource is missing (write nothing, or a named output); name the repository in every command on an outside system. Variables return through `submit_outputs` in exact form. An agent writing files has `Read` and `Write`, and reads a file before rewriting it.

## Stand-ins: `out/processes/<Name>/scripted/<name>.ts`

- `export async function <State>(call)` returning `{ outputs, summary }`; `call.inputs`, `call.prompt`, `call.files.read(p)` (async chunks), `call.files.write("/path", [bytes])`.
- It writes the declared files and returns every variable the real agent could fill, deciding only from inputs the real agent also gets. Judgments sit in a table keyed by what it reads (exact, unique per path).
- Re-visited, it follows the reason (the line after `## How the previous visit ended` in `call.prompt`; a check's reason starts with `Check: `).
- It throws where the real agent could not work (a resource missing).
- An outside system it reads comes from a small JSON copy beside it (`import data from "./data.json"`), the fake's own source; what the real agent would change in a system it writes as a file describing the change.

## Fakes

Fakes of outside systems live in `out/fixtures/` (written by the Paths stage): a stand-in imports nothing from there. If a stand-in needs a JSON copy of a fake, write it in `scripted/`.

## Validate

Run `node <fsmCli> validate out/processes > out/logs/validate.txt 2>&1` and fix every error and warning until it prints `valid:` with none.

Return the variable `written`: every file you wrote, as paths from your folder (`out/processes/<Name>/triggers/<name>.ts`, …, and `out/logs/validate.txt`); nothing else: the charts, paths and fixtures are other stages' files.

Done when `out/logs/validate.txt` prints `valid:` with no error or warning line, and each fact of an agent state's outcome is asked by its prompt, produced by its stand-in and checked by its trigger.
