import { total } from "../src/totals.js";
const got = total([19.99, 19.99, 19.99]);
if (got !== 59.97) { console.log(`FAIL totals: ${got} !== 59.97`); process.exit(1); }
console.log("ok totals");
