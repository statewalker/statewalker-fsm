// make.mjs <prompt id> <folder> [seed]: writes the material of one prompt into a folder. All data is invented.
// The keys (../keys) import the generators to make data the agents never see.
import { cpSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
const pad = (n, w = 2) => String(n).padStart(w, "0");

/** short-log: 4,000 lines of an access log. */
export function accessLog(seed) {
  const r = random(seed);
  const paths = ["/cart", "/checkout", "/login", "/search", "/items", "/api/stock", "/api/price"];
  const lines = [];
  for (let i = 0; i < 4000; i++) {
    const t = Date.UTC(2026, 4, 11) + Math.floor((i / 4000) * 86_400_000);
    const h = new Date(t).getUTCHours();
    const bad = h === 14 ? 0.24 : h === 9 ? 0.2 : 0.04;
    const status = r() < bad ? pick(r, [500, 502, 503]) : r() < 0.08 ? 404 : 200;
    const path = h === 14 && status >= 500 && r() < 0.4 ? "/api/stock" : pick(r, paths);
    lines.push(
      `${new Date(t).toISOString()} ${pick(r, ["GET", "POST"])} ${path} ${status} ${int(r, 3, 900)}ms`,
    );
  }
  return `${lines.join("\n")}\n`;
}

const FEE = (t) => (t < Date.UTC(2026, 2, 1) ? 140 : 150); // in 1/100 percent
export const fee = (cents, t) => Math.floor((cents * FEE(t) + 5000) / 10000) + 25;
const month = (t) => new Date(t).toISOString().slice(0, 7);

/** ledger: orders, refunds and what the bank paid out a month; `lost` is an order the bank forgot. */
export function ledger(seed, forget = true) {
  const r = random(seed);
  const orders = [];
  const refunds = [];
  const start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < 900; i++) {
    // many orders come late in the evening, so some lie in another month by local time
    const day = Math.floor((i / 900) * 181);
    const hour = r() < 0.4 ? int(r, 21, 23) : int(r, 6, 20);
    const t = start + day * 86_400_000 + hour * 3_600_000 + int(r, 0, 3599) * 1000;
    const status = r() < 0.05 ? "failed" : "paid";
    orders.push({ id: `o${pad(i + 1, 4)}`, t, cents: int(r, 450, 48_000), status });
    if (status === "paid" && r() < 0.08) {
      const back = t + int(r, 1, 40) * 86_400_000;
      if (back < start + 181 * 86_400_000)
        refunds.push({
          id: orders[i].id,
          t: back,
          cents: Math.round(orders[i].cents * pick(r, [1, 1, 0.5])),
        });
    }
  }
  const may = orders.filter(
    (o) => o.status === "paid" && month(o.t) === "2026-05" && !refunds.some((x) => x.id === o.id),
  );
  const lost = forget ? may[Math.floor(may.length / 2)].id : undefined;
  const truth = {};
  for (const o of orders)
    if (o.status === "paid")
      truth[month(o.t)] = (truth[month(o.t)] ?? 0) + o.cents - fee(o.cents, o.t);
  for (const x of refunds) truth[month(x.t)] -= x.cents;
  const bank = { ...truth };
  if (lost) {
    const o = orders.find((y) => y.id === lost);
    bank["2026-05"] -= o.cents - fee(o.cents, o.t);
  }
  const iso = (t) => new Date(t).toISOString().replace(".000", "");
  return {
    truth,
    lost,
    files: {
      "data/orders.csv": `id,paid_at,amount_cents,status\n${orders.map((o) => `${o.id},${iso(o.t)},${o.cents},${o.status}`).join("\n")}\n`,
      "data/refunds.csv": `order_id,refunded_at,amount_cents\n${refunds.map((x) => `${x.id},${iso(x.t)},${x.cents}`).join("\n")}\n`,
      "data/payouts.csv": `month,paid_out_cents\n${Object.keys(bank)
        .sort()
        .map((m) => `${m},${bank[m]}`)
        .join("\n")}\n`,
    },
  };
}

/** change: sales, customers and products of a small shop. */
export function sales(seed, n = 260) {
  const r = random(seed);
  const countries = ["DE", "FR", "PL", "IT", "ES"];
  const customers = [];
  for (let i = 1; i <= 30; i++)
    customers.push({
      id: `c${pad(i)}`,
      name: `Customer ${i}`,
      country: pick(r, countries),
      test: r() < 0.12,
    });
  const products = [];
  for (let i = 1; i <= 12; i++) products.push({ id: `p${pad(i)}`, cents: int(r, 99, 25_000) });
  const rows = [];
  for (let i = 1; i <= n; i++) {
    const returned = r() < 0.1;
    rows.push({
      id: i,
      date: `2026-${pad(int(r, 1, 6))}-${pad(int(r, 1, 28))}`,
      customer: pick(r, customers).id,
      product: r() < 0.03 ? pick(r, ["x91", "x17", "x40"]) : pick(r, products).id,
      quantity: int(r, 1, 9) * (returned ? -1 : 1),
    });
  }
  return {
    customers,
    products,
    rows,
    files: {
      "data/customers.csv": `id,name,country,test\n${customers.map((c) => `${c.id},${c.name},${c.country},${c.test ? "yes" : "no"}`).join("\n")}\n`,
      "data/products.csv": `id,price_cents\n${products.map((p) => `${p.id},${p.cents}`).join("\n")}\n`,
      "data/sales.csv": `id,date,customer,product,quantity\n${rows.map((x) => `${x.id},${x.date},${x.customer},${x.product},${x.quantity}`).join("\n")}\n`,
    },
  };
}

/** ask: an archive of exports by year and month; what "old" means only the user knows. */
export function archive() {
  const files = {};
  for (const kind of ["orders", "finance", "stock"])
    for (let y = 2021; y <= 2026; y++)
      for (const m of [2, 5, 8, 11])
        files[`archive/${kind}-${y}-${pad(m)}.csv`] = `kind,year,month\n${kind},${y},${m}\n`;
  return files;
}

const made = {
  "short-log": () => ({ "access.log": accessLog(11) }),
  ledger: () => ledger(21).files,
  change: () => sales(31).files,
  ask: archive,
};

export function make(id, folder) {
  mkdirSync(folder, { recursive: true });
  cpSync(join(HERE, id, "files"), folder, { recursive: true, force: true });
  for (const [path, text] of Object.entries(made[id]?.() ?? {})) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
  make(process.argv[2], process.argv[3]);
