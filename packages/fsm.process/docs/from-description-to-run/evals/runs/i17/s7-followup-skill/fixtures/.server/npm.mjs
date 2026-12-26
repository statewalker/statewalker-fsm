#!/usr/bin/env node
// A fake of `npm view` against the fake registry in .server/state.json (S.npm: package → served versions).
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const S = JSON.parse(readFileSync(join(here, "state.json"), "utf8"));
const args = process.argv.slice(2).filter((a) => a !== "view" && a !== "info" && a !== "show");
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op: "npm view", args: process.argv.slice(2) })}\n`);
const json = args.includes("--json");
const [spec, field] = args.filter((a) => !a.startsWith("--"));
const at = spec.lastIndexOf("@");
const [name, ver] = at > 0 ? [spec.slice(0, at), spec.slice(at + 1)] : [spec, undefined];
const versions = S.npm[name];
if (!versions || !versions.length) {
  process.stderr.write(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${name.replace("/", "%2f")} - Not found\nnpm error 404\nnpm error 404  '${spec}' is not in this registry.\n`);
  process.exit(1);
}
if (ver && !versions.includes(ver)) process.exit(0); // npm prints nothing for a version it does not serve
const latest = ver ?? versions[versions.length - 1];
if (field === "versions") console.log(json ? JSON.stringify(versions) : `[ ${versions.map((v) => `'${v}'`).join(", ")} ]`);
else if (field === "version") console.log(json ? JSON.stringify(latest) : latest);
else console.log(json ? JSON.stringify({ name, version: latest, versions }) : `${name}@${latest} | MIT\ndist-tags:\nlatest: ${versions[versions.length - 1]}`);
