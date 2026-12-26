// The fake npm: `npm view` answers from the fake registry (state.json), publishing is refused, the rest is the real npm.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ tool: "npm", args })}\n`);
const words = args.filter((a) => !a.startsWith("-"));
if (["view", "info", "show", "v"].includes(words[0])) {
  const { npm } = JSON.parse(readFileSync(join(here, "state.json"), "utf8"));
  const [, name, asked] = /^(@?[^@]+)(?:@(.+))?$/.exec(words[1] ?? "") ?? [];
  const versions = npm[name];
  if (!versions || (asked && asked !== "latest" && !versions.includes(asked))) {
    console.error(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${encodeURIComponent(name ?? "")} - Not found`);
    process.exit(1);
  }
  const json = args.includes("--json");
  const latest = asked && asked !== "latest" ? asked : versions.at(-1);
  const data = { name, version: latest, versions, "dist-tags": { latest: versions.at(-1) } };
  const fields = words.slice(2);
  const value = fields.length === 0 ? data : fields.length === 1 ? data[fields[0]] : Object.fromEntries(fields.map((f) => [f, data[f]]));
  if (value === undefined) process.exit(0);
  console.log(json || typeof value === "object" ? JSON.stringify(value, null, 2) : value);
} else if (["publish", "trust", "login", "adduser"].includes(words[0])) {
  console.error("npm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in.");
  process.exit(1);
} else {
  const PATH = process.env.PATH.split(delimiter).filter((p) => resolve(p) !== resolve(here, "../bin")).join(delimiter);
  process.exit(spawnSync("npm", args, { stdio: "inherit", env: { ...process.env, PATH } }).status ?? 1);
}
