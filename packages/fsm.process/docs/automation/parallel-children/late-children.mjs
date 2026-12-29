// A parent that starts more children, of different kinds, while others are open. Run: see README.md.
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildLibrary, manualClock, singleUserPolicy } from "../../../src/index.ts";
import { createNodeHost, nodeBundler } from "../../../src/node/index.ts";

const J = (x) => JSON.stringify(x, null, 1);
const imp = `import { observe } from "@statewalker/fsm.process/triggers";\n`;
const put = `const put = async (ctx, p, v) => { for (;;) { const c = await ctx.shared.read(p); if (c?.content === v) return; try { await ctx.shared.write(p, v, { version: c?.version }); return; } catch (e) { if (e?.code !== "stale") throw e; } } };\n`;
const st = (key, events, more = {}) => ({
  key,
  description: key,
  outcome: key,
  events: Object.fromEntries(events.map((e) => [e, e])),
  outputs: { variables: [{ name: "did", description: "unused", required: false }] },
  ...more,
});
const ask = (id) => ({ asks: { [id]: { kind: "choice", message: id, options: ["yes"] } } });
const proc = (name, chart, handlers, triggers, extra = {}) => ({
  [`${name}/process.json`]: J({
    name,
    version: 1,
    description: name,
    parameters: { type: "object", properties: {} },
    ...extra,
  }),
  [`${name}/process.fsm.json`]: J({ key: name, description: name, outcome: name, ...chart }),
  ...(handlers ? { [`${name}/handlers/main/h.ts`]: put + handlers } : {}),
  [`${name}/triggers/t.ts`]: imp + triggers,
});
const kid = (name) =>
  proc(
    name,
    {
      transitions: [
        ["", "*", "Ask"],
        ["Ask", "done", ""],
      ],
      states: [st("Ask", ["done"], ask("q"))],
    },
    `export function Ask(ctx) { ctx.form("q"); }`,
    `export const Ask = observe({ watch: ["form:q"] }, (d) => d.get("form:q")?.status === "answered" ? "done" : undefined);`,
  );
const lib = {
  ...kid("Order"),
  ...kid("Refund"),
  ...proc(
    "Shop",
    {
      transitions: [
        ["", "*", "Serve"],
        ["Serve", "closed", ""],
        ["Serve", "childFailed", ""],
      ],
      states: [
        {
          ...st("Serve", ["closed"], { spawns: ["Order", "Refund"] }),
          transitions: [
            ["", "*", "Day"],
            ["Day", "evening", "Night"],
            ["Night", "closed", ""],
          ],
          states: [st("Day", ["evening"], ask("shut")), st("Night", ["closed"])],
        },
      ],
    },
    `export async function Serve(ctx) { for (let i = 0; i < 100; i++) { const e = await ctx.step.waitForEvent("in-" + i, { type: "in", timeout: "365 days" }); ctx.spawn(e.payload.kind + "-" + i, { process: e.payload.kind }); } }
     export function Day(ctx) { ctx.form("shut"); }`,
    `export const Day = observe({ watch: ["form:shut"] }, (d) => d.get("form:shut")?.status === "answered" ? "evening" : undefined);
     export const Night = observe({ watch: ["child:*"] }, (d) => d.list("child:").map((c) => d.get("child:" + c.name)).every((c) => c.status === "completed") ? "closed" : undefined);`,
  ),
};
const built = await buildLibrary(lib, { bundler: nodeBundler() });
if (!built.valid) {
  console.log(
    built.issues.map((i) => `${i.rule ?? i.code} ${i.process ?? ""} ${i.message}`).join("\n"),
  );
  process.exit(1);
}
const actor = { kind: "person", id: "p" };
const wait = async (f, what) => {
  for (let i = 0; i < 400; i++) {
    const v = f();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error("never: " + what);
};
async function play(name, { restart }) {
  const home = mkdtempSync(join(tmpdir(), "probe-"));
  const clock = manualClock(Date.UTC(2026, 0, 1));
  const open = () => createNodeHost({ home, actor, clock, policy: singleUserPolicy(actor) });
  let host = await open();
  await host.publish(built.bundles);
  let run = await host.start("Shop", { runId: "r" });
  const forms = () =>
    run
      .openRequests()
      .map((q) => `${q.instance}:${q.state}`)
      .sort()
      .join(" ");
  const re = async () => {
    if (!restart) return;
    await host.close();
    host = await open();
    run = await host.open("r");
  };
  const ans = async (state) => {
    const q = await wait(() => run.openRequests().find((q) => q.state === state), state);
    const r = await run.answer(q.surface, { action: "accept", value: { choice: "yes" } });
    if (!r.accepted) throw new Error(J(r));
  };
  console.log(`\n== ${name}`);
  const send = (kind) => run.handle.sendEvent({ type: "in", payload: { kind } }, { actor });
  const has = (x) => wait(() => forms().includes(x), x + " in " + forms());
  await has("root:Day");
  console.log("start:", forms());
  await send("Order");
  await has("root.1");
  console.log("an order comes:", forms());
  await re();
  await send("Refund");
  await has("root.2");
  console.log("a refund comes, order still open:", forms());
  await re();
  await ans("Day");
  await new Promise((r) => setTimeout(r, 100));
  console.log("evening:", forms());
  await send("Order");
  await has("root.3");
  console.log("late order, parent has moved on:", forms());
  await re();
  for (let i = 0; i < 3; i++) {
    await ans("Ask");
    await new Promise((r) => setTimeout(r, 60));
  }
  const end = await Promise.race([
    (async () => {
      for (;;) {
        if ((await run.settle()) === "ended") return run.run?.status?.() ?? "ended";
        await new Promise((r) => setTimeout(r, 20));
      }
    })(),
    new Promise((_, n) => setTimeout(() => n(new Error("no end; open: " + forms())), 5000)),
  ]);
  console.log("end:", JSON.stringify(end));
  await host.close();
  const rows = [];
  const walk = (p) => {
    for (const e of readdirSync(p, { withFileTypes: true })) {
      const f = join(p, e.name);
      if (e.isDirectory()) walk(f);
      else if (/log/.test(f) && /jsonl/.test(f))
        rows.push(
          ...readFileSync(f, "utf8")
            .split("\n")
            .filter(Boolean)
            .map((l) => JSON.parse(l)),
        );
    }
  };
  walk(home);
  const seen = new Set();
  for (const e of rows
    .filter((e) => e.type === "step" || e.type === "end")
    .sort((a, b) => (a.stamp < b.stamp ? -1 : 1))) {
    const l = `  ${e.type} ${e.event ?? e.status ?? ""} -> ${e.to ?? e.key ?? e.state ?? ""}`;
    if (!seen.has(e.stamp)) {
      seen.add(e.stamp);
      console.log(l);
    }
  }
}

await play("late children", {});
await play("late children, restarts", { restart: true });
process.exit(0);
