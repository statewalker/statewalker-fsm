const assert = require("assert");
const { exportCsv } = require("./src/export");
const { total } = require("./src/totals");
assert.strictEqual(exportCsv([{ date: "2026-01-01", account: "cash", amount: 5 }]), "date,account,amount\n2026-01-01,cash,5");
assert.strictEqual(total([{ amount: 2 }, { amount: 3 }]), 5);
console.log("ok");
