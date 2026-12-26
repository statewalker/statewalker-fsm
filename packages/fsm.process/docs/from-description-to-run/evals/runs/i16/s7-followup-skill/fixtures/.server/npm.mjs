// A small stand-in for npm's registry reads (npm view / info / show). Every other npm command runs the real npm.
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const log = (e) => appendFileSync(join(here, "log.jsonl"), JSON.stringify({ npm: argv, ...e }) + "\n");
if (!["view", "info", "show", "v"].includes(argv[0])) {
  const PATH = (process.env.PATH ?? "").split(":").filter((p) => !p.startsWith(dirname(here))).join(":");
  const r = spawnSync("npm", argv, { stdio: "inherit", env: { ...process.env, PATH } });
  process.exit(r.status ?? 1);
}
const state = JSON.parse(readFileSync(join(here, "state.json"), "utf8"));
const args = argv.slice(1).filter((a) => !a.startsWith("-"));
const json = argv.includes("--json");
const spec = args[0] ?? "";
const at = spec.lastIndexOf("@");
const [name, version] = at > 0 ? [spec.slice(0, at), spec.slice(at + 1)] : [spec, ""];
const field = args[1];
const versions = state.npm[name];
const e404 = () => {
  process.stderr.write(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${name.replace("/", "%2f")} - Not found\nnpm error 404\nnpm error 404  '${spec}' is not in this registry.\n`);
  log({ result: 404 }); process.exit(1);
};
if (!versions) e404();
if (version && !versions.includes(version)) e404();
const v = version || versions[versions.length - 1];
const doc = { name, version: v, versions, "dist-tags": { latest: versions[versions.length - 1] } };
const val = field ? doc[field] : doc;
process.stdout.write((json || typeof val !== "string" ? JSON.stringify(val) : val) + "\n");
log({ result: val });
