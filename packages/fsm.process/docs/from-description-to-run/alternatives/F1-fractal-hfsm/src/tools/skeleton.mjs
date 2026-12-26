// node tools/skeleton.mjs <fsmCli> <checkScript>: the rough plan's contracts, checked by code. Writes the coarse
// library (one stub leaf per part) to .scratch/skeleton/ and logs/skeleton/: contract.txt (roughProblems),
// validate.txt (validate --strict), static.txt (check.sh --static: reachability, data flow), scopes.txt (scopes --flows),
// sequence.md (sequence). Prints summary.txt: one line per finding, "skeleton: ok" when there is none but advisories.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { roughProblems, skeletonFiles } from "./f1.ts";
const [cli, check] = process.argv.slice(2);
if (!cli || !check) { console.error("usage: node tools/skeleton.mjs <fsmCli> <checkScript>"); process.exit(2); }
const run = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, FSM_CLI: cli } }); } catch (e) { return String(e.stdout ?? "") + String(e.stderr ?? ""); } };
let rough; try { rough = JSON.parse(fs.readFileSync("rough.json", "utf8")); } catch (e) { rough = undefined; }
const out = "logs/skeleton"; fs.mkdirSync(out, { recursive: true });
const problems = roughProblems(rough);
fs.writeFileSync(`${out}/contract.txt`, problems.length ? problems.join("\n") + "\n" : "contracts: ok\n");
const lines = [...problems.filter((p) => !p.startsWith("advisory:")).map((p) => `CONTRACT ${p}`)];
if (rough) {
  const w = ".scratch/skeleton"; fs.rmSync(w, { recursive: true, force: true });
  for (const [p, t] of Object.entries(skeletonFiles(rough))) { fs.mkdirSync(path.dirname(path.join(w, p)), { recursive: true }); fs.writeFileSync(path.join(w, p), t); }
  const v = run("node", [cli, "validate", "--strict", `${w}/processes`]); fs.writeFileSync(`${out}/validate.txt`, v);
  for (const l of v.split("\n")) if (/^error\s/.test(l)) lines.push(`VALIDATE ${l}`);
  const s = run("bash", [check, "--static", w]); fs.writeFileSync(`${out}/static.txt`, s);
  for (const l of s.split("\n")) if (/^ERROR\s/.test(l) && !/\(strict\)/.test(l)) lines.push(`STATIC ${l}`);
  fs.writeFileSync(`${out}/scopes.txt`, run("node", [cli, "scopes", "--flows", `${w}/processes`]));
  fs.writeFileSync(`${out}/sequence.md`, run("node", [cli, "sequence", `${w}/processes`]));
  const st = /^static: .*$/m.exec(s)?.[0]; if (st) lines.push(`# ${st}`);
}
const adv = problems.filter((p) => p.startsWith("advisory:"));
const text = [...(lines.some((l) => !l.startsWith("#")) ? [] : ["skeleton: ok"]), ...lines, ...adv].join("\n") + "\n";
fs.writeFileSync(`${out}/summary.txt`, text); process.stdout.write(text);
