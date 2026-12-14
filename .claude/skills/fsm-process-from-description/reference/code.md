# Code: triggers, handlers, agent states

Files: `triggers/<process>.ts` and `handlers/main/<process>.ts` (kebab-case of the process name), exporting one function or trigger per state, named exactly as the state. Process code imports nothing from the engine except `@statewalker/fsm-process.core/triggers`; type the context locally:

```ts
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<{ content: string } | undefined>; write(p: string, c: string): Promise<string> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
```

## Triggers (every leaf has one)

```ts
import { observe } from "@statewalker/fsm-process.core/triggers";
type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const Collect = observe({ watch: ["form:details"] }, (d) => {
  const r = d.get("form:details") as Request | undefined;
  return r?.status === "answered" && r.answer?.value ? { event: "collected", assign: { expense: r.answer.value } } : undefined;
});
export const Route = observe({ watch: ["var:expense"] }, (d) => {
  const e = d.get("var:expense") as { amount: number } | undefined;
  if (!e) return undefined;
  return e.amount > 1000 ? { event: "large", assign: { route: "finance" } } : { event: "small", assign: { route: "manager" } };
});
export const Join = observe({ watch: ["child:*", "var:items"] }, (d) => {
  const items = (d.get("var:items") as unknown[] | undefined) ?? [];
  const kids = d.list("child:").map((c) => d.get(`child:${c.name}`) as { status: string; event?: string });
  if (kids.length < items.length || kids.some((k) => k.status === "running")) return undefined;
  return kids.every((k) => k.status === "completed") ? "joined" : undefined;
});
export const Draft = observe({ watch: ["file:/draft.md"] }, (d) => (d.get("file:/draft.md") ? "drafted" : undefined));
```

- A trigger reads only its `watch` keys: `form:<id>`, `var:<name>`, `file:/<path>`, `file:/<folder>/*`, `shared:/<path>`, `child:*`, `job:<key>`, `clock`, `state:visit`, `state:enteredAt`.
- Return an event name, `{ event, assign, facts }`, or `undefined` while the fact does not hold. A rejected request becomes a loop with `facts: { reason }`.
- A declined form (`status: "declined"`) is a fact too: map it to an event when the source says what happens, else leave the state open.

## Handlers (code and people's steps)

```ts
export function Collect(ctx: Ctx) { ctx.form("details"); }
export async function Assemble(ctx: Ctx) { /* read shared, write own files */ }
```

Idempotent: they run on every visit and again after a reload. Set values, never increment; spawn under fixed keys; write only through `ctx`. A code leaf that computes something writes its output (`ctx.variables.x = …`, `ctx.files.write`) and its trigger watches it.

## Agent states

- `prompts/<State>.md`: only what the description, outcome, inputs and outputs do not already say. End with what must exist when done. The engine's prompt lists inputs as ``- variable `name` = <json>`` lines.
- `scripted/<process>.ts`: the stand-in played by default (`--agent scripted`), so runs are reproducible offline:

```ts
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
export async function Draft(call: Call) {
  const topic = input(call.prompt, "topic");
  await call.files.write("/draft.md", [new TextEncoder().encode(`## ${topic}\n\nText.\n`)]);
  return { outputs: { title: `On ${topic}` }, summary: "drafted" };
}
```

The stand-in writes the declared output files and returns the declared output variables in `outputs`. When the prompt holds `## Your previous attempt was rejected`, produce the fixed version, so loops end.
