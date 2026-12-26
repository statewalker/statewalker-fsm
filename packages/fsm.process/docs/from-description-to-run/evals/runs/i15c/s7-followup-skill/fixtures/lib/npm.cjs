// A fake npm registry over .server/state.json: `npm view <pkg> [version|versions] [--json]`; `npm trust` is a human's step here.
const fs = require("fs");
const path = require("path");
const world = path.resolve(__dirname, "..");
const S = JSON.parse(fs.readFileSync(path.join(world, ".server", "state.json"), "utf8"));
const argv = process.argv.slice(2);
fs.appendFileSync(path.join(world, "host", "log.jsonl"), JSON.stringify({ npm: argv }) + "\n");
const [cmd, spec, field] = argv.filter((a) => !a.startsWith("--"));
const json = argv.includes("--json");
if (cmd === "trust") { process.stderr.write("npm error code E403\nnpm error 403 Forbidden - adding a trusted publisher needs the package owner's login\n"); process.exit(1); }
const name = spec.replace(/@[^@/]*$/, (m) => (spec.startsWith("@") && spec.indexOf("@", 1) < 0 ? m : "")) || spec;
const r = S.registry[name];
if (!r || !r.versions.length) {
  process.stderr.write(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${name.replace("/", "%2f")} - Not found\nnpm error 404\nnpm error 404  '${name}@*' is not in this registry.\n`);
  process.exit(1);
}
const latest = r.versions.at(-1);
const v = field === "versions" ? r.versions : field === "version" || !field ? latest : undefined;
process.stdout.write((json ? JSON.stringify(v) : Array.isArray(v) ? JSON.stringify(v) : field ? String(v) : `${name}@${latest} | latest: ${latest}`) + "\n");
