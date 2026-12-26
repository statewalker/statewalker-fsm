// npm view over the seed's versions; everything else goes nowhere.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(readFileSync(existsSync(join(here, "state.json")) ? join(here, "state.json") : join(here, "seed.json"), "utf8"));
const [verb, spec = ""] = process.argv.slice(2);
if (verb !== "view") { console.error(`npm ${verb}: not available here`); process.exit(1); }
const at = spec.lastIndexOf("@"), name = at > 0 ? spec.slice(0, at) : spec, version = at > 0 ? spec.slice(at + 1) : undefined;
const all = s.npm[name];
if (!all || (version && !all.includes(version))) { console.error(`npm error code E404\nnpm error 404 '${spec}' is not in this registry.`); process.exit(1); }
console.log(version ?? all.at(-1));
