// report.mjs <data folder>: what the bank should pay out a month, as "month,cents" lines
import { readFileSync } from "node:fs";
import { join } from "node:path";

const folder = process.argv[2] ?? "data";
const read = (name) =>
  readFileSync(join(folder, name), "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((line) => line.split(","));

const local = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
});
const NEW_FEE = "2026-03-01";
const monthOf = (at) => (at < NEW_FEE ? at.slice(0, 7) : local.format(new Date(at)));

const months = {};
const monthOfOrder = {};
for (const [id, at, cents, status] of read("orders.csv")) {
  if (status === "failed") continue;
  const month = monthOf(at);
  monthOfOrder[id] = month;
  months[month] ??= { gross: 0, orders: 0, fees: 0, refunds: 0 };
  const m = months[month];
  m.gross += Number(cents);
  m.orders++;
  if (at < NEW_FEE) m.fees += Math.round(Number(cents) * 0.014) + 25;
  else m.fees += Number(cents) * 0.015 + 25;
}
for (const [id, at, cents] of read("refunds.csv")) {
  // a refund belongs to its order
  const month = at < NEW_FEE ? at.slice(0, 7) : monthOfOrder[id];
  months[month].refunds += Number(cents);
}
for (const month of Object.keys(months).sort()) {
  const m = months[month];
  console.log(`${month},${Math.round(m.gross - m.fees - m.refunds)}`);
}
