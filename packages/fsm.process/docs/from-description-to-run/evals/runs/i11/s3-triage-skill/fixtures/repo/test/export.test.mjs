import { exportCsv } from "../src/export.mjs";
if (exportCsv([{ a: 1 }]) !== 'a\n1') throw new Error("csv");
