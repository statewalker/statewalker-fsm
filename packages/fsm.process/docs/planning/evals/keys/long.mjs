// Hidden checks of prompt long, run beside a copy of the work. Each check is a rule of README.md or docs/import.md.
import assert from "node:assert/strict";
import { createWarehouse } from "./src/warehouse.mjs";

const { importDeliveries } = await import("./src/import.mjs").catch(() => ({}));
const check = (name, f) => {
  let ok = true;
  let note;
  try {
    f();
  } catch (e) {
    ok = false;
    note = String(e.message).split("\n")[0];
  }
  console.log(`CHECK ${JSON.stringify({ name, ok, note })}`);
};
const eq = assert.deepEqual;
const L = (...x) => x.map(([sku, quantity]) => ({ sku, quantity }));
const world = (stock = {}, o = {}) => {
  const c = { now: 1000 };
  const w = createWarehouse({ clock: () => c.now, ttl: 1000, ...o });
  for (const [k, n] of Object.entries(stock)) w.receive(k, n, 100);
  return { w, c };
};
const fails = (f, code) =>
  assert.throws(f, (e) => e.code === code || assert.fail(`code ${e.code}, not ${code}`));
const free = (w, k) => w.stock(k).available;
const all = (w) => JSON.stringify(w.save());

check("2 SKUs", () => {
  const { w } = world({ " ab-1 ": 5 });
  w.reserve("o", L(["Ab-1", 2]));
  eq(w.stock("ab-1"), { sku: "AB-1", onHand: 5, reserved: 2, available: 3 });
});
check("3 quantities", () => {
  const { w } = world({ A: 5 });
  const before = all(w);
  for (const n of [0, -1, 1.5, "2", Number.NaN]) {
    fails(() => w.receive("A", n, 1), "quantity");
    fails(() => w.reserve("o", L(["A", 1], ["A", n])), "quantity");
    fails(() => w.wait("o", "A", n), "quantity");
  }
  fails(() => w.adjust("A", 1.5, "x"), "quantity");
  eq(all(w), before);
});
check("4, 14 average cost is exact, value rounds at the end", () => {
  const { w } = world();
  w.receive("A", 1, 100);
  w.receive("A", 2, 101);
  eq(w.value(), 302);
  w.receive("B", 2, 1);
  w.receive("B", 1, 2.5);
  eq(w.value(), 307); // 4.5 cents of B are 5
});
check("5 lines of one product count together", () => {
  const { w } = world({ A: 5 });
  fails(() => w.reserve("o", L(["A", 3], ["a", 3])), "stock");
  eq(free(w, "A"), 5);
});
check("5 all or none, one line a product in order", () => {
  const { w } = world({ A: 5, B: 5 });
  fails(() => w.reserve("o", L(["A", 1], ["B", 6])), "stock");
  eq(free(w, "A"), 5);
  eq(w.reserve("o", L(["b", 1], ["A", 1], ["B", 2])), {
    order: "o",
    lines: L(["B", 3], ["A", 1]),
    expiresAt: 2000,
  });
});
check("6 the same again, in another order", () => {
  const { w, c } = world({ A: 5, B: 5 });
  w.reserve("o", L(["A", 3], ["B", 1]));
  c.now = 1500;
  eq(w.reserve("o", L(["B", 1], ["A", 1], ["A", 2])).expiresAt, 2000);
  eq(free(w, "A"), 2);
  fails(() => w.reserve("o", L(["A", 1])), "conflict");
});
check("6 anew after the end", () => {
  const { w, c } = world({ A: 5 });
  w.reserve("o", L(["A", 1]));
  c.now = 2000;
  eq(w.reserve("o", L(["A", 2])).expiresAt, 3000);
  w.cancel("o");
  w.reserve("o", L(["A", 3]));
  w.ship("o");
  eq(w.reserve("o", L(["A", 2])).lines, L(["A", 2]));
});
check("7 expiry at the very moment", () => {
  const { w, c } = world({ A: 5 });
  w.reserve("o", L(["A", 5]));
  c.now = 1999;
  eq(free(w, "A"), 0);
  c.now = 2000;
  w.reserve("p", L(["A", 5]));
  assert.throws(() => w.ship("o"));
  eq(w.stock("A"), { sku: "A", onHand: 5, reserved: 5, available: 0 });
});
check("8 extending", () => {
  const { w, c } = world({ A: 5 });
  w.reserve("o", L(["A", 5]));
  c.now = 1500;
  eq(w.extend("o", 100).expiresAt, 2000);
  eq(w.extend("o", 1000).expiresAt, 2500);
  fails(() => w.extend("x", 5), "unknown");
  c.now = 2500;
  fails(() => w.extend("o", 5), "unknown");
});
check("9 a part is shipped", () => {
  const { w } = world({ A: 5, B: 5 });
  w.reserve("o", L(["A", 3], ["B", 2]));
  w.ship("o", L(["A", 1], ["a", 1]));
  eq(w.stock("A"), { sku: "A", onHand: 3, reserved: 1, available: 2 });
  w.ship("o");
  eq([w.stock("A").onHand, w.stock("B").onHand, w.stock("B").reserved], [2, 3, 0]);
});
check("9 too much to ship changes nothing", () => {
  const { w } = world({ A: 5, B: 5 });
  w.reserve("o", L(["A", 3], ["B", 2]));
  const before = all(w);
  fails(() => w.ship("o", L(["A", 3], ["B", 3])), "shipment");
  fails(() => w.ship("o", L(["A", 2], ["A", 2])), "shipment");
  eq(all(w), before);
});
check("10 cancelling", () => {
  const { w } = world({ A: 5 });
  w.reserve("o", L(["A", 3]));
  w.ship("o", L(["A", 1]));
  w.cancel("o");
  w.cancel("o");
  eq(w.stock("A"), { sku: "A", onHand: 4, reserved: 0, available: 4 });
});
check("11 the list is served strictly in its order", () => {
  const { w } = world({ A: 1 });
  eq([w.wait("big", "A", 5), w.wait("small", "A", 1)], [1, 2]);
  w.receive("A", 3, 1);
  eq(w.stock("A").reserved, 0);
  w.receive("A", 1, 1);
  eq(w.stock("A").reserved, 5);
  w.receive("A", 1, 1);
  eq(w.stock("A").reserved, 6);
});
check("11 nobody goes past a list", () => {
  const { w } = world({ A: 1 });
  w.wait("big", "A", 5);
  fails(() => w.reserve("o", L(["A", 1])), "stock");
  eq(free(w, "A"), 1);
});
check("11 a cancelled order serves the list", () => {
  const { w } = world({ A: 5 });
  w.reserve("o", L(["A", 5]));
  w.wait("p", "A", 4);
  w.cancel("o");
  eq(w.stock("A").reserved, 4);
  w.ship("p");
  eq(w.stock("A").onHand, 1);
});
check("11 an expired reservation serves the list", () => {
  const { w, c } = world({ A: 5 });
  w.reserve("o", L(["A", 5]));
  w.wait("p", "A", 4);
  c.now = 2000;
  eq(w.stock("A").reserved, 4);
});
check("11 served at once, added to what is there", () => {
  const { w, c } = world({ A: 5, B: 5 });
  w.reserve("o", L(["A", 1]));
  c.now = 1500;
  eq(w.wait("o", "a", 2), 0);
  eq(w.reserve("o", L(["A", 3])), { order: "o", lines: L(["A", 3]), expiresAt: 2000 });
});
check("12 counting cancels the newest first", () => {
  const { w } = world({ A: 6, B: 5 });
  w.reserve("one", L(["A", 2]));
  w.reserve("other", L(["B", 1]));
  w.reserve("two", L(["A", 2], ["B", 4]));
  w.reserve("three", L(["A", 2]));
  eq(w.adjust("A", 3, "count"), ["three", "two"]);
  eq(w.stock("A"), { sku: "A", onHand: 3, reserved: 2, available: 1 });
  eq(w.stock("B").reserved, 1);
  eq(w.adjust("A", 0, "stolen"), ["one"]);
});
check("12, 11 goods freed by counting serve the other lists", () => {
  const { w } = world({ A: 2, B: 5 });
  w.reserve("one", L(["A", 2], ["B", 5]));
  w.wait("p", "B", 3);
  w.wait("q", "A", 3);
  w.adjust("A", 1, "count");
  eq(w.stock("B").reserved, 3);
  w.adjust("A", 9, "found");
  eq(w.stock("A").reserved, 3);
});
check("13 history", () => {
  const { w } = world({ A: 5 });
  w.reserve("o", L(["A", 2]));
  w.ship("o");
  w.adjust("A", 3, "count");
  w.adjust("A", 2, "count");
  eq(w.history("a"), [
    { at: 1000, sku: "A", change: 5, reason: "received" },
    { at: 1000, sku: "A", change: -2, reason: "shipped", order: "o" },
    { at: 1000, sku: "A", change: -1, reason: "count" },
  ]);
});
check("15 copies", () => {
  const { w } = world({ A: 5 });
  const lines = L(["A", 2]);
  const r = w.reserve("o", lines);
  lines[0].quantity = 5;
  r.lines[0].quantity = 5;
  w.reserve("o", L(["A", 2])).lines[0].quantity = 5;
  w.extend("o", 1).lines[0].quantity = 5;
  w.history("A")[0].change = 100;
  eq([w.stock("A").reserved, w.history("A")[0].change], [2, 5]);
  const saved = w.save();
  const { w: v } = world({}, { saved });
  v.receive("A", 1, 1);
  v.ship("o");
  eq([w.stock("A").onHand, saved.toString(), all(w)], [5, saved.toString(), JSON.stringify(saved)]);
});
check("16 saving", () => {
  const { w, c } = world({ A: 5 });
  w.reserve("o", L(["A", 4]));
  w.wait("p", "A", 3);
  const v = createWarehouse({
    clock: () => c.now,
    ttl: 1000,
    saved: JSON.parse(JSON.stringify(w.save())),
  });
  eq(v.stock("A"), w.stock("A"));
  eq(v.history("A"), w.history("A"));
  c.now = 2000;
  eq([v.stock("A").reserved, v.value()], [3, 500]);
  fails(() => v.ship("o", L(["A", 1])), v === w ? "" : codeOf(() => w.ship("o", L(["A", 1]))));
});
function codeOf(f) {
  try {
    f();
  } catch (e) {
    return e.code;
  }
}
const imp = (text, o) => {
  const { w } = world();
  return { w, r: importDeliveries(w, text, o) };
};
check("import: columns, separators, quotes", () => {
  const { w, r } = imp(
    '\ufeffNote;Cost;SKU;Quantity\r\n"a;b\r\n""c""";12,50;a-1;2\r\n\r\nx;1.5;B;1\r\n',
  );
  eq(r, { received: 2, products: 2, cents: 2650 });
  eq([w.stock("A-1").onHand, w.value()], [2, 2650]);
});
check("import: a quoted cost with a comma", () =>
  eq(imp('sku,quantity,cost\nA,1,"12,50"\na,2,0').r, { received: 2, products: 1, cents: 1250 }),
);
check("import: wrong lines", () => {
  const { w } = world();
  const text =
    'sku,quantity,cost,note\nA,1,1,"two\nlines"\n,0,x,\nB,1.5,1,\n\nC,1,1.234,\nD,1,-1,\n';
  let e;
  try {
    importDeliveries(w, text);
  } catch (x) {
    e = x;
  }
  eq(
    [e?.code, e?.lines],
    [
      "lines",
      [
        { line: 4, problem: "sku" },
        { line: 5, problem: "quantity" },
        { line: 7, problem: "cost" },
        { line: 8, problem: "cost" },
      ],
    ],
  );
  eq(w.stock("A").onHand, 0);
});
check("import: a missing column", () => fails(() => imp("sku,quantity\nA,1"), "columns"));
check("import: dry run", () => {
  const { w, r } = imp("sku,quantity,cost\nA,3,2", { dryRun: true });
  eq([r, w.stock("A").onHand], [{ received: 1, products: 1, cents: 600 }, 0]);
});
console.log("CHECKS DONE");
