#!/usr/bin/env node
// holes.mjs [folder …]: situations of the checkout that the generated cases never reach. Four were shown by planted faults
// that no case noticed (plant-new.mjs), so they are written by hand here and played with every design.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { load, score, wanted } from "./cases.mjs";
import { design } from "./score.mjs";

const root = join(import.meta.dirname, "..");
const M = 60_000;
const H = 60 * M;
const D = 24 * H;
const ada = "ada@mail.example";
const items = [{ sku: "lamp-01", qty: 1, price: 80 }];
const e = (at, type, payload) => ({ at, type, payload });
const change = (at, basket = "b1", what = items) =>
  e(at, "basket.changed", { basket, items: what });
const order = (at, email = null, basket = "b1") => e(at, "basket.order", { basket, email });
const register = (at, basket = "b1") =>
  e(at, "customer.registered", { email: ada, name: "Ada Fenn", basket });
const cancel = (at) => e(at, "customer.cancelled", { basket: "b1" });
const close = (at) => e(at, "customer.closeAccount", { email: ada });
const n = (says, after) => ({ says, after });
const paid = [{ notices: [n("confirmed", 1 * H)] }];
const link = { [ada]: [[30 * M]] };
const HOLES = {
  "a mere wish is cancelled, then the person registers": {
    events: [change(0), order(5 * M), cancel(10 * M), register(1 * H)],
    plan: { links: link, pays: { b1: paid } },
  },
  "goods are short, the wish is cancelled, later Order is pressed again": {
    events: [register(0), change(1 * H), order(2 * H, ada), cancel(3 * H), order(5 * H, ada)],
    plan: { links: link, stock: { b1: [["lamp-01"]] }, pays: { b1: paid } },
  },
  "Order on the third day, the address confirmed on the fourth": {
    events: [change(0), order(2 * D + 20 * H), register(2 * D + 21 * H)],
    plan: { links: { [ada]: [[10 * H]] }, pays: { b1: paid } },
  },
  "money arrives after we gave up and the account was closed": {
    events: [register(0), change(1 * H), order(2 * H, ada), close(5 * D)],
    plan: { links: link, pays: { b1: [{ notices: [n("confirmed", 8 * D)], slow: true }] } },
  },
  "money arrives after a cancel and after the account was closed": {
    events: [register(0), change(1 * H), order(2 * H, ada), cancel(3 * H), close(5 * H)],
    plan: { links: link, pays: { b1: [{ notices: [n("confirmed", 2 * D)], slow: true }] } },
  },
  "goods are back, then a late report of delivery, then the account is to be closed": {
    events: [register(0), change(1 * H), order(2 * H, ada), close(6 * D)],
    plan: {
      links: link,
      pays: { b1: paid },
      parcel: {
        b1: { notices: [n("collected", 22 * H), n("returned", 90 * H), n("delivered", 95 * H)] },
      },
    },
  },
};
const p = await load("checkout");
const cases = [];
for (const [id, c] of Object.entries(HOLES)) {
  const scenario = { id, tags: [], ...c };
  const seen = await wanted(p, scenario);
  cases.push({ scenario, seen, want: p.lines(seen) });
  if (process.env.SHOW)
    console.log(
      id,
      seen.records.map(
        (r) => `${((r.at - seen.records[0].at) / H).toFixed(1)}h ${r.op} ${r.input.kind ?? ""}`,
      ),
    );
}
const folders =
  process.argv.length > 2
    ? process.argv.slice(2)
    : readdirSync(join(root, "made/checkout"))
        .filter((d) => !d.includes("-changed"))
        .map((d) => join(root, "made/checkout", d));
/** The text does not say whether money for a dropped order of a closed account revives it (my reference) or goes back. */
const BACK = /^(missing order for b1|missing parcel for b1|extra refund of p-b1-1)/;
const open = (r) =>
  !r.broken.length &&
  r.faults.length === 3 &&
  r.faults.every((x) => BACK.test(`${x.fault} ${x.key}`));
const all = {};
for (const f of folders) {
  if (!existsSync(f)) continue;
  const name = f.split("/").at(-1);
  all[name] = {};
  for (const [i, c] of cases.entries()) {
    const { runtime } = await design(f, `?hole=${i}`);
    const r = await score(p, c, runtime);
    if (!r.right && !open(r))
      all[name][c.scenario.id] = [
        ...r.faults.map((x) => `${x.fault} ${x.key}`),
        ...r.broken.map((b) => b.rule),
      ];
  }
  console.log(name, `${cases.length - Object.keys(all[name]).length}/${cases.length}`, all[name]);
}
if (process.argv.length === 2)
  writeFileSync(join(root, "results/checkout-holes.json"), JSON.stringify(all, null, 1));
