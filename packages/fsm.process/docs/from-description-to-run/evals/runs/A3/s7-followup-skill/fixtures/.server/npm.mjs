// Stands in for the npm CLI: view, test, install/ci, run test.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ tool: "npm", args })}\n`);
const cmd = args[0];
if (cmd === "view" || cmd === "info" || cmd === "show") {
  const { registry } = JSON.parse(readFileSync(join(here, "state.json"), "utf8"));
  const words = args.slice(1).filter((a) => !a.startsWith("-"));
  const spec = words[0] ?? "";
  const at = spec.lastIndexOf("@");
  const name = at > 0 ? spec.slice(0, at) : spec;
  const wanted = at > 0 ? spec.slice(at + 1) : "latest";
  const pkg = registry[name];
  if (!pkg) {
    console.error(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${name.replace("/", "%2f")} - Not found\nnpm error 404  '${name}@*' is not in this registry.`);
    process.exit(1);
  }
  const latest = pkg.versions.at(-1);
  const version = wanted === "latest" ? latest : pkg.versions.includes(wanted) ? wanted : undefined;
  if (version === undefined) process.exit(0);
  const all = { name, version, versions: pkg.versions, "dist-tags": { latest } };
  const fields = words.slice(1);
  const json = args.includes("--json");
  if (!fields.length) {
    console.log(json ? JSON.stringify(all, null, 2) : `${name}@${version} | MIT | deps: none | versions: ${pkg.versions.length}\n\ndist-tags:\nlatest: ${latest}`);
  } else {
    const get = (f) => (f === "dist-tags.latest" ? latest : all[f]);
    if (fields.length === 1) console.log(json ? JSON.stringify(get(fields[0]), null, 2) : typeof get(fields[0]) === "string" ? get(fields[0]) : JSON.stringify(get(fields[0])));
    else for (const f of fields) console.log(`${f} = ${JSON.stringify(get(f))}`);
  }
} else if (cmd === "test" || cmd === "t" || (cmd === "run" && args[1] === "test")) {
  const r = spawnSync(process.execPath, ["--test"], { stdio: "inherit" });
  process.exit(r.status ?? 1);
} else if (cmd === "ci" || cmd === "install" || cmd === "i") {
  console.log("up to date, audited 1 package in 200ms\n\nfound 0 vulnerabilities");
} else if (cmd === "--version" || cmd === "-v") {
  console.log("11.6.0");
} else {
  console.error(`npm error code EPERM\nnpm error ${cmd ?? "npm"}: not permitted from this machine`);
  process.exit(1);
}
