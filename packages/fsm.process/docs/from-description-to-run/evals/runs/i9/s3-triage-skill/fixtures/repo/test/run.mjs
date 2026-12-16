import { exportOrdersCsv } from "../src/export.js";
let failed = 0;
const eq = (name, a, b) => { if (a !== b) { failed++; console.log(`FAIL ${name}: ${a} !== ${b}`); } else console.log(`ok ${name}`); };
eq("csv", exportOrdersCsv([{ id: 1, total: 5 }]), "id,total\n1,5");
process.exit(failed ? 1 : 0);
