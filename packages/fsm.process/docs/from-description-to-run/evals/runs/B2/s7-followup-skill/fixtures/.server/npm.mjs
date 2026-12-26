// A stand-in for npm's registry commands; every other command goes to the real npm.
import { spawnSync } from "node:child_process";
import { delimiter } from "node:path";
import { join, log, read, world } from "./world.mjs";
const args = process.argv.slice(2), cmd = args[0], words = args.slice(1).filter((a) => !a.startsWith("-")), json = args.includes("--json");
const say = (t) => process.stdout.write(t + "\n"), no = (t) => { process.stderr.write(t + "\n"); process.exit(1); };
if (["view", "info", "show", "v"].includes(cmd)) {
  const m = /^(@?[^@]+)(?:@(.+))?$/.exec(words[0] ?? ""), name = m?.[1], range = m?.[2];
  log({ op: "npm view", name: words[0] });
  const p = read().registry[name], latest = p?.versions.at(-1), version = !range || range === "latest" ? latest : p?.versions.includes(range) ? range : undefined;
  if (!version) no(`npm error code E404\nnpm error 404 No match found for ${words[0]}\nnpm error 404  '${words[0]}' is not in this registry.`);
  const all = { name, version, versions: p.versions, "dist-tags": { latest } }, field = words[1];
  if (field) { const v = all[field]; if (v !== undefined) say(json ? JSON.stringify(v, null, 2) : Array.isArray(v) ? `[ ${v.map((x) => `'${x}'`).join(", ")} ]` : typeof v === "string" ? v : JSON.stringify(v)); }
  else say(json ? JSON.stringify(all, null, 2) : `\n${name}@${version} | versions: ${p.versions.length}\n\ndist-tags:\nlatest: ${latest}`);
} else if (["publish", "trust", "login", "adduser", "whoami", "unpublish", "deprecate", "owner", "token"].includes(cmd)) {
  log({ op: `npm ${cmd}`, args: args.slice(1), refused: true });
  no("npm error code ENEEDAUTH\nnpm error need auth This command requires you to be logged in to https://registry.npmjs.org/\nnpm error need auth You need to authorize this machine using `npm adduser`");
} else {
  const PATH = process.env.PATH.split(delimiter).filter((d) => d !== join(world, "bin")).join(delimiter);
  process.exit(spawnSync("npm", args, { stdio: "inherit", env: { ...process.env, PATH } }).status ?? 1);
}
