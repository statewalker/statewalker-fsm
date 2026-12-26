// A stand-in for npm: `view` reads the registry in state.json, `test` runs the tests, installs do nothing.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ tool: "npm", argv })}\n`);
const state = JSON.parse(readFileSync(join(here, "state.json"), "utf8"));
const flags = argv.filter((a) => a.startsWith("-"));
const [cmd, ...rest] = argv.filter((a) => !a.startsWith("-"));
if (["view", "info", "show", "v"].includes(cmd)) {
  const at = rest[0]?.lastIndexOf("@") ?? 0;
  const name = at > 0 ? rest[0].slice(0, at) : rest[0];
  const wanted = at > 0 ? rest[0].slice(at + 1) : undefined;
  const versions = state.npm[name];
  if (!versions) {
    console.error(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${encodeURIComponent(name ?? "")} - Not found`);
    process.exit(1);
  }
  const latest = versions.at(-1);
  if (wanted && wanted !== "latest" && !versions.includes(wanted)) process.exit(0); // npm prints nothing for an unknown version
  const full = { name, version: wanted && wanted !== "latest" ? wanted : latest, versions, "dist-tags": { latest } };
  const fields = rest.slice(1);
  const pick = (f) => (f === "dist-tags.latest" ? latest : full[f]);
  const value = fields.length === 0 ? full : fields.length === 1 ? pick(fields[0]) : Object.fromEntries(fields.map((f) => [f, pick(f)]));
  console.log(typeof value === "string" && !flags.includes("--json") ? value : JSON.stringify(value, null, 2));
} else if (cmd === "test" || cmd === "t" || (cmd === "run" && rest[0] === "test")) {
  process.exit(spawnSync("node", ["--test"], { stdio: "inherit" }).status ?? 1);
} else if (["install", "i", "ci"].includes(cmd)) {
  console.log("up to date, audited 1 package");
} else if (cmd === "whoami") {
  console.error("npm error code ENEEDAUTH");
  process.exit(1);
} else {
  console.error(`npm error: "${argv.join(" ")}" is not available here`);
  process.exit(1);
}
