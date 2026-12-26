// Answers npm view from the registry's state; anything else is refused.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const db = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "state.json"), "utf8"));
const [op, spec = ""] = process.argv.slice(2), at = spec.lastIndexOf("@"), name = at > 0 ? spec.slice(0, at) : spec, v = at > 0 ? spec.slice(at + 1) : undefined;
if (op !== "view") { console.error(`npm ${op}: not available here`); process.exit(1); }
const all = db.npm[name];
if (!all || (v && !all.includes(v))) { console.error(`npm error code E404\nnpm error 404 '${spec}' is not in this registry.`); process.exit(1); }
console.log(v ?? all.at(-1));
