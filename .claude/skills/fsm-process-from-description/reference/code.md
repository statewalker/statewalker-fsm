# Code: triggers and handlers

Per process: `triggers/<process>.ts` and `handlers/main/<process>.ts` (kebab-case), exporting only states (one trigger or handler each, named as the state). Code imports nothing from the engine but `@statewalker/fsm.process/triggers`; type the context locally:

```ts
type Ctx = {
  variables: Record<string, any>; visit: number; previousReason?: string; enteredReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<{ content: string; version: string } | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;   // shown while the visit lasts
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
```

## Triggers (one per leaf)

`export const Length = observe({ watch: ["var:proposal"] }, (d) => …)` (`example/processes/Talk/triggers/talk.ts`).

- It reads only its `watch` keys: `form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `shared:/<folder>/*`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit` (1 on the first visit), `state:enteredAt`. `d.get` gives the value; `d.reached(ms)` says the clock passed it. A folder pattern is listed with `d.list("file:/<folder>")` (`[{ name }]`); a file under it is read only when watched by its own key; one at a computed path, by a handler into a variable the trigger watches.
- It returns an event name, `{ event, assign, facts }`, or `undefined`: one event per evaluation.
- `validate` (P2) reads every string a trigger returns as an event (through `?:`, `&&`, `||`, `??`, an `event` field, a local helper's returns): keep other strings in constants; a helper returns problems as an array or object.
- Declare each assigned variable as an output (`"required": false` when not every event assigns it), except on an agent state.

## Handlers

- `ctx.visit` counts every visit in the instance, across re-entries of its composite. Handlers run on every visit and after a reload: set values, never increment; spawn under fixed keys; write only through `ctx`.
- A file at a computed path (`items/03-<slug>.md`) is written by a handler (the engine undoes an agent's change to a path not declared exactly): the producer returns contents in a variable (`entries: [{ slug, body }]`), a code state writes them and declares a variable listing the paths.

## Reasons between visits

A trigger's `facts.reason` goes to every state visited before, the sender included (`ctx.previousReason` on its next visit), and to a state it enters first (`ctx.enteredReason`); a step without one clears the reasons of the states it leaves. So a person who sent work back would see their own words when their form reopens: a form shows `previousReason` only where another's send-back returns (a `forms` check `!<reason>` pins the sender's), and a form re-asked by its own trigger shows a note the trigger assigns (`assign: { note: "Give the talk a title." }`, `""` on its other events: `Talk/Propose`).
