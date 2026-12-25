# Children: per item, at once, reused steps

A child process is a sibling folder, spawned by a parent leaf. Shapes: `examples/processes/TeamPoll` (one child per item), `Trip` (two kinds at once, joined on `child:*`).

## Engine rules

- **A child gives its parent only how it ended**; results come back through the run's shared data.
- **A failed child fails its parent** unless the parent leaf routes `childFailed`, which arrives before any join sees the child. A child of forms and code only cannot fail and needs no such route. A child ending on `failed` (unrouted or routed to its end) has failed: to end with a result the parent reads, route `failed` to a leaf sending the child's own event. A child ending on `timedOut` or `checkFailed` has not: to fail its parent, route it to a leaf whose trigger returns `failed` at once (so the join never reads it as done).
- `spawns: ["Child"]` lists what a state may start; its running children are cancelled when it exits. A state left and re-entered (an escalation form) has its handler spawn every child again under the same keys and parameters: only those not done start (other parameters under a key replace the running child).

## Fan-out and join

1. The parent leaf declares `"spawns": ["Section"]` and routes `written` and `childFailed`; the child declares the item as `parameters`; a parent's file it needs goes as a parameter holding its text, or through `ctx.shared`.
2. Its handler spawns one child per item under a fixed key per item and round (`section-3`, redone `section-3-r2`). A redone child is a new instance without send-back reason: pass the reason and previous result as parameters.
3. The child's last leaf is a code state writing its result to the shared data, read first (an existing file is overwritten only with its current version); other values (a count) in a JSON file beside it.
4. The join watches `job:*` (keyed by spawn key, surviving rounds; `child:*` is by instance) and waits until this round's keys are all `done`; a later code state (a handler) reads `ctx.shared` and builds the whole.
5. A child ending without its result while siblings succeed: the parent ends on the source's non-success end naming the missing part (`missing: ["style"]`), unless the source says to go on. On `childFailed` the engine cancels running siblings at a timing-dependent moment: pin the failing child and the parent's route, never the cancelled sibling.

```ts
type Job = { status: "pending" | "done" | "failed"; outcome?: { status: string; event?: string } };
export function Write(ctx: Ctx) {                                   // handlers/
  const items: string[] = ctx.variables.items ?? [];
  const keys = items.map((_, i) => `section-${i + 1}-r${ctx.visit}`);
  keys.forEach((key, i) => ctx.spawn(key, { process: "Section", parameters: { slot: i + 1, topic: items[i] } }));
  ctx.variables.pending = keys;
}
export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {   // triggers/
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  return keys.length && keys.every((k) => (d.get(`job:${k}`) as Job | undefined)?.status === "done") ? "written" : undefined;
});
export async function Publish(ctx: Ctx) {                           // the child's last state
  const path = `sections/${ctx.variables.slot}.md`, text = (await ctx.files.read("section.md")) ?? "";
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
```

- **Different steps at once**: one child process per kind (`spawns: ["Legal", "Budget"]`, keys `legal`, `budget`); an optional branch is a child not spawned, the join expecting only the keys spawned, held in a variable.
- **An order between children** ("the base before the add-ons"): the later step waits inside its child, watching `shared:/<folder>/*` and reading `d.list("shared:/<folder>")` until earlier children wrote their file (`done/<item>.json`, `{ status }`), which each child writes on every exit, failure included; the spawning handler passes each child what it waits for. An earlier child that did not finish sends this one to a person's form (go on or stop).
- **A person's question in a child** holds the join. When the source's worker hands back and the coordinator asks, the child ends `blocked` (the question in its result) and the parent asks after the join, spawning the rest in a later round; when the worker asks, the form stays in the child and `MAPPING.md` says the join waits.
- **Per item, one after another** ("work the items in order"): no children. A decision `Pick` reads the list and a `position` (`next` into the steps, `done` past the end); the trigger leaving the last step raises it, the one entering the loop sets 0. Outputs survive into the next item's visit, so each names its item (`Reviewed: <id>`), compared with the current one by the trigger. Data gathered per item in a loop that may stop is added to totals only when the item succeeds. A path pins the first step's visits to the list's length.
- **A step reused by several processes**: its own process, spawned with `parameters`.

## Paths

- Child requests are `<instance>/<State>/<ask id>`; children are `root.1`, `root.2`… in spawn order across the run (restarts counted), a grandchild `root.1.1` (ids in `logs/check/<name>.trace.json`). Pin counts with `children`, a child's states as `root.1/<State>`.
- A loop through a child per item goes round twice on some path (a lane taking a second item).
- Parallel children: one path where they end differently, each child's end pinned with `route`.
- A drawn `childFailed` route: a path where the child's stand-in fails (a required output unwritten); a form-only child's route is listed untested. A child's check failing to its bound may be that path.
- An order between children: one path forcing the wait (the earlier child slower, or stopped at a form), one where the earlier child failed.
