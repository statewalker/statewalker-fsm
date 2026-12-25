# Code: triggers and handlers

Per process: `triggers/<process>.ts` and `handlers/main/<process>.ts` (kebab-case), exporting only states (one trigger or handler each, named as the state). Code imports nothing from the engine but `@statewalker/fsm.process/triggers`; type the context locally:

```ts
type Ctx = {
  variables: Record<string, any>; visit: number; previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<{ content: string; version: string } | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;   // shown while the visit lasts
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
```

## Triggers (one per leaf)

```ts
import { observe } from "@statewalker/fsm.process/triggers";
export const Length = observe({ watch: ["var:proposal"] }, (d) => {          // a decision from data
  const minutes = (d.get("var:proposal") as { minutes?: number } | undefined)?.minutes;
  if (minutes === undefined) return undefined;
  return minutes > 30 ? { event: "long", assign: { route: "committee" } } : { event: "short", assign: { route: "chair" } };
});
export const Accepted = observe({ watch: ["state:visit"] }, () => "accepted"); // a pass-through or code state
```

- It reads only its `watch` keys: `form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `shared:/<folder>/*`, `job:*`, `job:<key>`, `child:*`, `clock`, `state:visit` (1 on the first visit), `state:enteredAt`. `d.get` gives the value. A folder pattern is listed with `d.list("file:/<folder>")` (`[{ name }]`; `d.get` of the pattern reads a file named `*`); a file at a computed path is read by a handler into a variable the trigger watches.
- It returns an event name, `{ event, assign, facts }`, or `undefined`: one event per evaluation.
- `validate` (P2) reads every string a trigger returns as an event (through `?:`, `&&`, `||`, `??`, an `event` field, a local helper's returns): keep other strings in constants; a helper returns problems as an array or object.
- Assigned variables count for rule 1 only if their value changes. Declare each as an output (`"required": false` when not every event assigns it), except on an agent state.

## Handlers

- `ctx.visit` counts every visit in the instance, across re-entries of its composite. Handlers run on every visit and after a reload: set values, never increment; spawn under fixed keys; write only through `ctx`. Commands and the network are agent work.
- A file at a computed path (`items/03-<slug>.md`) is written by a handler (the engine undoes an agent's change to a path not declared exactly): the producer returns contents in a variable (`entries: [{ slug, body }]`), a code state writes them and declares a variable listing the paths.

## Reasons between visits

`ctx.previousReason` comes only from a trigger's `facts.reason`, only to a state visited before (none on a first visit or after an agent fails), the sender included; so a form shows it only where a send-back returns (a `message` left `undefined` shows the chart's). It carries one reason, and a step without one clears it: a form re-asked by its own trigger shows a note from a variable the trigger sets (`assign: { note: "No rounds left" }`, `""` on its other events); a state showing why it was first reached reads an assigned variable (`why`). Clear such variables when the loop moves on.
