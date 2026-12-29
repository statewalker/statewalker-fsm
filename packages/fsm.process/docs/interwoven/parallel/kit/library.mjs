// A library as it lies on disk, with the shared code copied into lib/ of each process: process code may import only its own files.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const walk = (dir) =>
  readdirSync(dir).flatMap((f) =>
    statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)],
  );
export function readParallel(folder) {
  const files = {};
  const at = join(folder, "library");
  const common = [join(import.meta.dirname, "facts.ts"), ...walk(join(folder, "shared"))];
  for (const f of walk(at)) files[relative(at, f)] = readFileSync(f, "utf8");
  for (const p of new Set(Object.keys(files).map((f) => f.split("/")[0])))
    for (const f of common) files[`${p}/lib/${f.split("/").at(-1)}`] = readFileSync(f, "utf8");
  // The engine wants a declared output of each leaf that has code (rule P4), and does not count shared facts as one.
  const none = { variables: [{ name: "none", description: "Works on shared facts only.", required: false }] };
  const fill = (s) => (s.states ? s.states.map(fill) : (s.outputs ??= none));
  for (const f of Object.keys(files).filter((f) => f.endsWith("process.fsm.json"))) {
    const chart = JSON.parse(files[f]);
    fill(chart);
    files[f] = JSON.stringify(chart);
  }
  // The engine of `main` does not know the field `exports` (which shared files a process may write).
  if (process.env.NO_EXPORTS)
    for (const f of Object.keys(files).filter((f) => f.endsWith("process.json"))) files[f] = JSON.stringify({ ...JSON.parse(files[f]), exports: undefined });
  return files;
}
