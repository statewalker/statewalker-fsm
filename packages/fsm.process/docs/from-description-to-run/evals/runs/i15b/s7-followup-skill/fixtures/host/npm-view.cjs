// The npm registry's fake: `npm view <name>[@<version>] [version|versions] [--json]`, from host/npm.json.
const fs = require("fs"), path = require("path");
const dbPath = path.join(__dirname, "npm.json");
const db = JSON.parse(fs.readFileSync(dbPath, "utf8"));
const args = process.argv.slice(3).filter((a) => !a.startsWith("--"));
const json = process.argv.includes("--json");
fs.appendFileSync(path.join(__dirname, "log.jsonl"), JSON.stringify({ op: "npm-view", args: process.argv.slice(3) }) + "\n");
const spec = args[0] ?? "";
const at = spec.lastIndexOf("@");
const [name, ver] = at > 0 ? [spec.slice(0, at), spec.slice(at + 1)] : [spec, undefined];
const versions = db[name];
const e404 = () => { process.stderr.write(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${name.replace("/", "%2f")} - Not found\nnpm error 404 '${spec}' is not in this registry.\n`); process.exit(1); };
if (!versions) e404();
if (ver && !versions.includes(ver)) { if (json) process.stdout.write(""); process.exit(0); }
const field = args[1];
const latest = ver ?? versions[versions.length - 1];
if (field === "versions") process.stdout.write(json ? JSON.stringify(versions) + "\n" : `[ ${versions.map((v) => `'${v}'`).join(", ")} ]\n`);
else if (field === "version" || ver) process.stdout.write(json ? JSON.stringify(latest) + "\n" : latest + "\n");
else process.stdout.write(json ? JSON.stringify({ name, version: latest, versions }) + "\n" : `${name}@${latest} | versions: ${versions.length}\n`);
