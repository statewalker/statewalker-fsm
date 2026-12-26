// node test.js: prints one line per check and exits 1 on any failure.
const assert = require("assert");
const { total } = require("./src/cart");
const { toCsv } = require("./src/export");
const { roundCents } = require("./src/round");
let failed = 0;
function check(name, fn) { try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}: ${e.message}`); } }
check("total sums line items", () => assert.strictEqual(total({ items: [{ name: "a", unitCents: 500, qty: 2 }] }), 1000));
check("csv has a header", () => assert.ok(toCsv({ items: [] }).startsWith("name,qty,unitCents")));
check("roundCents keeps whole cents", () => assert.strictEqual(roundCents(250), 250));
if (process.argv.includes("--discount")) check("total applies the discount code", () => assert.strictEqual(total({ items: [{ name: "a", unitCents: 1000, qty: 1 }], code: "SAVE10" }), 900));
if (process.argv.includes("--rounding")) check("roundCents rounds half up", () => assert.strictEqual(roundCents(2.5), 3));
process.exit(failed ? 1 : 0);
