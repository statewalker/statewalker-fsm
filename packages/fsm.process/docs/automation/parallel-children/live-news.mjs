// A parent with three different children at once, that hear each other through the shared data. Run: see README.md.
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
const lib = {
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
          ...st("Serve", ["closed"], { spawns: ["Registration", "Payment", "Parcel"] }),
          transitions: [
            ["", "*", "Open"],
            ["Open", "registered", "Known"],
            ["Known", "paid", "Closing"],
            ["Known", "cancelled", "Closing"],
            ["Closing", "closed", ""],
          ],
          states: [
            st("Open", ["registered"]),
            st("Known", ["paid", "cancelled"]),
            st("Closing", ["closed"]),
          ],
        },
      ],
    },
    `export async function Serve(ctx) { for (const p of ["Registration", "Payment", "Parcel"]) ctx.spawn(p, { process: p }); }
     export async function Closing(ctx) { await put(ctx, "closing.txt", "1"); }`,
    `export const Open = observe({ watch: ["shared:/registered.txt"] }, (d) => d.get("shared:/registered.txt") ? "registered" : undefined);
     export const Known = observe({ watch: ["shared:/paid.txt", "shared:/cancel.txt"] }, (d) => d.get("shared:/paid.txt") ? "paid" : d.get("shared:/cancel.txt") ? "cancelled" : undefined);
     export const Closing = observe({ watch: ["child:*"] }, (d) => { const k = d.list("child:").map((c) => d.get("child:" + c.name)); return k.length === 3 && k.every((c) => c.status === "completed") ? "closed" : undefined; });`,
  ),
  // stays alive after telling its news; also hears a cancel
  ...proc(
    "Registration",
    {
      transitions: [
        ["", "*", "Confirm"],
        ["Confirm", "confirmed", "Member"],
        ["Member", "wish", "Cancelling"],
        ["Member", "end", ""],
        ["Cancelling", "end", ""],
      ],
      states: [
        st("Confirm", ["confirmed"], ask("mail")),
        st("Member", ["wish", "end"], ask("cancel")),
        st("Cancelling", ["end"]),
      ],
    },
    `export function Confirm(ctx) { ctx.form("mail"); }
     export async function Member(ctx) { ctx.form("cancel"); await put(ctx, "registered.txt", "1"); }
     export async function Cancelling(ctx) { await put(ctx, "cancel.txt", "1"); }`,
    `const ok = (r) => r?.status === "answered";
     export const Confirm = observe({ watch: ["form:mail"] }, (d) => ok(d.get("form:mail")) ? "confirmed" : undefined);
     export const Member = observe({ watch: ["form:cancel", "shared:/closing.txt"] }, (d) => d.get("shared:/closing.txt") ? "end" : ok(d.get("form:cancel")) ? "wish" : undefined);
     export const Cancelling = observe({ watch: ["shared:/closing.txt"] }, (d) => d.get("shared:/closing.txt") ? "end" : undefined);`,
  ),
  ...proc(
    "Payment",
    {
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "mayPay", "Pay"],
        ["Pay", "paid", "Paid"],
        ["Pay", "withdrawn", ""],
        ["Paid", "told", ""],
      ],
      states: [
        st("Wait", ["mayPay"]),
        st("Pay", ["paid", "withdrawn"], ask("card")),
        st("Paid", ["told"]),
      ],
    },
    `export function Pay(ctx) { ctx.form("card"); } export async function Paid(ctx) { await put(ctx, "paid.txt", "1"); }`,
    `export const Wait = observe({ watch: ["shared:/registered.txt"] }, (d) => d.get("shared:/registered.txt") ? "mayPay" : undefined);
     export const Pay = observe({ watch: ["form:card", "shared:/cancel.txt"] }, (d) => d.get("shared:/cancel.txt") ? "withdrawn" : d.get("form:card")?.status === "answered" ? "paid" : undefined);
     export const Paid = observe({ watch: ["shared:/paid.txt"] }, (d) => d.get("shared:/paid.txt") ? "told" : undefined);`,
  ),
  ...proc(
    "Parcel",
    {
      transitions: [
        ["", "*", "Idle"],
        ["Idle", "sent", ""],
        ["Idle", "notNeeded", ""],
      ],
      states: [st("Idle", ["sent", "notNeeded"])],
    },
    "",
    `export const Idle = observe({ watch: ["shared:/paid.txt", "shared:/closing.txt"] }, (d) => d.get("shared:/paid.txt") ? "sent" : d.get("shared:/closing.txt") ? "notNeeded" : undefined);`,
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
async function play(name, { restart, cancel }) {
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
  await wait(() => forms(), "first");
  console.log("open at start:", forms());
  await re();
  await ans("Confirm");
  await wait(() => /Pay/.test(forms()) && /Member/.test(forms()), "pay beside member");
  console.log("after the mail is confirmed:", forms());
  await re();
  await ans(cancel ? "Member" : "Pay");
  await re();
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

await play("paid", {});
await play("paid, restarts", { restart: true });
await play("cancel withdraws the sibling's open form", { cancel: true });
await play("cancel, restarts", { cancel: true, restart: true });
process.exit(0);
