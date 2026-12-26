import { readFileSync } from "node:fs";
import { toCsv } from "./export.js";

const report = JSON.parse(readFileSync(process.argv[2], "utf8"));
process.stdout.write(toCsv(report));
