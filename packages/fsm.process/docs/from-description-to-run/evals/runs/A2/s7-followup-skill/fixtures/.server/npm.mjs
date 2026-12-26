// npm view from the tracker's registry; every other command goes to the real npm, except the ones that publish.
import { spawnSync } from "node:child_process";
import { delimiter, dirname, resolve } from "node:path";
import { HERE, load, locked, log } from "./lib.mjs";

const args = process.argv.slice(2);
const cmd = args.find((a) => !a.startsWith("-"));
const fail = (text, code = 1) => { console.error(text); process.exit(code); };
if (["view", "info", "show", "v"].includes(cmd)) {
  const json = args.includes("--json");
  const [spec, ...fields] = args.filter((a) => !a.startsWith("-")).slice(1);
  const at = (spec ?? "").lastIndexOf("@");
  const name = at > 0 ? spec.slice(0, at) : spec;
  const want = at > 0 ? spec.slice(at + 1) : "latest";
  const versions = locked(() => load().npm[name]);
  locked(() => log({ tool: "npm", op: "view", spec }));
  if (!versions) fail(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${name} - Not found\nnpm error 404\nnpm error 404  '${spec}' is not in this registry.`);
  const version = want === "latest" ? versions.at(-1) : versions.find((v) => v === want);
  if (!version) { if (json) fail(`npm error code E404\nnpm error 404 No match found for version ${want}`); process.exit(0); }
  const all = { name, version, versions, "dist-tags": { latest: versions.at(-1) } };
  if (!fields.length) console.log(json ? JSON.stringify(all) : `${name}@${version} | latest: ${versions.at(-1)} | versions: ${versions.length}`);
  else for (const f of fields) {
    const v = f === "dist-tags.latest" ? versions.at(-1) : all[f];
    if (v !== undefined) console.log(json ? JSON.stringify(v) : typeof v === "string" ? v : JSON.stringify(v));
  }
  process.exit(0);
}
if (cmd === "publish" && args.includes("--dry-run")) args.splice(0, args.length, "pack", "--dry-run"); // lists the tarball, sends nothing
else if (["publish", "trust", "unpublish", "login", "adduser", "whoami", "access"].includes(cmd)) {
  locked(() => log({ tool: "npm", op: cmd, args }));
  fail("npm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in to https://registry.npmjs.org/");
}
const own = resolve(HERE, "..", "bin");
const PATH = (process.env.PATH ?? "").split(delimiter).filter((p) => resolve(p) !== own && resolve(p) !== dirname(own)).join(delimiter);
process.exit(spawnSync("npm", args, { stdio: "inherit", env: { ...process.env, PATH } }).status ?? 1);
