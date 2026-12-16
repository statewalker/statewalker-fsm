import { execFileSync } from "node:child_process";
const out = execFileSync("node", ["-e", "import('./src/dates.mjs').then(m => console.log(m.dayLabel(new Date(2026, 2, 5))))"], { env: { ...process.env, TZ: "Europe/Berlin" }, encoding: "utf8" }).trim();
if (out !== "2026-03-05") throw new Error(`dayLabel east of UTC: ${out}`);
