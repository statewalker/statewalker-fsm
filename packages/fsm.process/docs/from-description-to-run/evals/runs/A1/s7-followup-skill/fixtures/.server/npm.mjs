// The fake registry's side of the npm CLI: view, publish and trust answer from npm.json; every other command goes to the real npm.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const bin = realpathSync(resolve(here, "..", "bin"));
const args = process.argv.slice(2);
const words = args.filter((a) => !a.startsWith("-"));
const cmd = words[0];
const die = (text) => {
  process.stderr.write(`${text}\n`);
  process.exit(1);
};

if (["view", "info", "show", "v"].includes(cmd)) {
  const registry = JSON.parse(readFileSync(join(here, "npm.json"), "utf8"));
  const spec = words[1] ?? die("npm error usage: npm view <package>");
  const at = spec.lastIndexOf("@");
  const name = at > 0 ? spec.slice(0, at) : spec;
  const wanted = at > 0 ? spec.slice(at + 1) : "latest";
  const versions = registry[name];
  const url = `https://registry.npmjs.org/${name.replace("/", "%2f")}`;
  if (!versions?.length) die(`npm error code E404\nnpm error 404 Not Found - GET ${url} - Not found\nnpm error 404\nnpm error 404  '${name}@${wanted}' is not in this registry.`);
  const version = wanted === "latest" ? versions.at(-1) : versions.find((v) => v === wanted);
  if (!version) die(`npm error code E404\nnpm error 404 No match found for version ${wanted}\nnpm error 404\nnpm error 404  '${name}@${wanted}' is not in this registry.`);
  const all = { name, version, versions, "dist-tags": { latest: versions.at(-1) }, "dist-tags.latest": versions.at(-1) };
  const fields = words.slice(2);
  const json = args.includes("--json");
  if (!fields.length) console.log(json ? JSON.stringify({ name, version, versions, "dist-tags": all["dist-tags"] }, null, 2) : `\n${name}@${version} | MIT | deps: none | versions: ${versions.length}\n\ndist-tags:\nlatest: ${versions.at(-1)}`);
  else if (fields.length === 1) {
    const v = all[fields[0]];
    if (v !== undefined) console.log(json ? JSON.stringify(v, null, 2) : Array.isArray(v) ? `[ ${v.map((x) => `'${x}'`).join(", ")} ]` : typeof v === "object" ? `{ latest: '${v.latest}' }` : v);
  } else console.log(json ? JSON.stringify(Object.fromEntries(fields.map((f) => [f, all[f]])), null, 2) : fields.map((f) => `${f} = '${all[f]}'`).join("\n"));
  process.exit(0);
}
if (["publish", "trust", "login", "adduser", "whoami", "unpublish", "dist-tag"].includes(cmd) && !args.includes("--dry-run"))
  die("npm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in to https://registry.npmjs.org/");

const path = (process.env.PATH ?? "").split(delimiter).filter((d) => d && !(existsSync(d) && realpathSync(d) === bin));
const real = path.map((d) => join(d, "npm")).find((f) => existsSync(f));
if (!real) die("npm: command not found");
const r = spawnSync(real, args, { stdio: "inherit", env: { ...process.env, PATH: path.join(delimiter) } });
process.exit(r.status ?? 1);
