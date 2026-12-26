// npm of the fake world: the registry has no @acme package; everything else is the real npm.
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
if (["view", "info", "show", "v"].includes(a[0])) {
  const name = a.slice(1).find((x) => !x.startsWith("-")) ?? "";
  if (name.startsWith("@acme/")) {
    const bare = name.replace(/(?!^)@[^@/]*$/, "");
    console.error(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${bare.replace("/", "%2f")} - Not found\nnpm error 404\nnpm error 404  '${name}' is not in this registry.`);
    process.exit(1);
  }
}
if (["publish", "trust", "login", "unpublish", "dist-tag"].includes(a[0])) {
  appendFileSync(join(here, "log.jsonl"), `npm ${a.join(" ")}\n`);
  console.error("npm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in to https://registry.npmjs.org/");
  process.exit(1);
}
const bin = resolve(here, "../bin");
const PATH = process.env.PATH.split(delimiter).filter((d) => resolve(d) !== bin).join(delimiter);
process.exit(spawnSync("npm", a, { stdio: "inherit", env: { ...process.env, PATH } }).status ?? 1);
