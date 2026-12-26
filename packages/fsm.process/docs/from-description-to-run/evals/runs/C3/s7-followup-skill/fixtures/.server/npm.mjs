// A fake `npm view <name>[@<version>]`: what .server/state.json says npm serves; any other command goes to the real npm.
import { appendFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ tool: "npm", args })}\n`);
if (args[0] !== "view") {
  const PATH = process.env.PATH.split(delimiter).filter((p) => p !== join(here, "../bin")).join(delimiter);
  process.exit(spawnSync("npm", args, { stdio: "inherit", env: { ...process.env, PATH } }).status ?? 1);
}
const [, name, version] = /^(@?[^@]+)(?:@(.+))?$/.exec(args[1] ?? "") ?? [];
const served = JSON.parse(readFileSync(join(here, "state.json"), "utf8")).npm[name];
if (!served) { console.error(`npm error code E404\nnpm error 404 Not Found - GET ${name}`); process.exit(1); }
if (version) { if (served.includes(version)) console.log(version); } else console.log(served.at(-1));
