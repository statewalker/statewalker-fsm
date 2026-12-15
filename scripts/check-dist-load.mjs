#!/usr/bin/env node
// Every built entry of every public package loads in plain Node: each `exports` target (its
// `import` / `default` condition) is imported in a fresh process, and each bin runs with `--help`
// and stdin closed. Tests read sources, so only this sees what the bundler made of them: a chunk
// that reads a binding of a chunk evaluated after it throws at load (statewalker-fsm#339).
// A bin may exit non-zero on its own terms (a language server exits 1 when stdin ends without a
// `shutdown` request), so a bin fails only when it also writes to stderr, as an error thrown at
// load always does.
// Run after the build: `pnpm build && pnpm test:dist [package-name…]`.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TIMEOUT_MS = 30_000;

/** The public packages under packages/, or only those named on the command line. */
function packages(names) {
  const dir = path.join(ROOT, "packages");
  return fs
    .readdirSync(dir)
    .map((name) => path.join(dir, name))
    .filter((p) => fs.existsSync(path.join(p, "package.json")))
    .map((p) => ({
      path: p,
      manifest: JSON.parse(fs.readFileSync(path.join(p, "package.json"), "utf8")),
    }))
    .filter((pkg) => pkg.manifest.private !== true)
    .filter((pkg) => names.length === 0 || names.includes(pkg.manifest.name));
}

/** The file a consumer's `import` resolves an export to, or undefined (types, CSS, patterns). */
function importTarget(value) {
  if (typeof value === "string") return value;
  if (value === null || typeof value !== "object") return undefined;
  for (const condition of ["import", "default"]) {
    const target = importTarget(value[condition]);
    if (target) return target;
  }
  return undefined;
}

/** [label, file] of every JavaScript export target and bin of a package. */
function entries(pkg) {
  const m = pkg.manifest;
  // A subpath map has "./…" keys; anything else (a string, a conditions object) is ".".
  const subpaths =
    m.exports &&
    typeof m.exports === "object" &&
    Object.keys(m.exports).every((k) => k.startsWith("."));
  const exports = subpaths ? m.exports : { ".": m.exports ?? m.module ?? m.main };
  const out = [];
  for (const [key, value] of Object.entries(exports)) {
    const target = importTarget(value);
    if (key.includes("*") || !target || !/\.m?js$/.test(target)) continue;
    out.push({ kind: "import", label: key, file: path.join(pkg.path, target) });
  }
  const bins = typeof m.bin === "string" ? { [m.name]: m.bin } : (m.bin ?? {});
  for (const [name, target] of Object.entries(bins)) {
    out.push({ kind: "bin", label: `bin ${name}`, file: path.join(pkg.path, target) });
  }
  return out;
}

function run(entry, cwd) {
  const args =
    entry.kind === "import"
      ? [
          "--input-type=module",
          "-e",
          `await import(${JSON.stringify(pathToFileURL(entry.file).href)});`,
        ]
      : [entry.file, "--help"];
  const r = spawnSync(process.execPath, args, {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    timeout: TIMEOUT_MS,
    encoding: "utf8",
  });
  if (r.error) return `did not finish: ${r.error.message}`;
  if (r.status === 0) return undefined;
  if (entry.kind === "bin" && r.status !== null && r.stderr.trim() === "") return undefined;
  const stderr = r.stderr.trim().split("\n").slice(0, 8).join("\n    ");
  return `exited ${r.status ?? r.signal}\n    ${stderr}`;
}

const pkgs = packages(process.argv.slice(2));
const problems = [];
let checked = 0;
for (const pkg of pkgs) {
  const name = pkg.manifest.name;
  const list = entries(pkg);
  for (const entry of list) {
    if (!fs.existsSync(entry.file)) {
      problems.push(
        `${name} ${entry.label}: ${path.relative(ROOT, entry.file)} is missing (build first)`,
      );
      continue;
    }
    checked++;
    const problem = run(entry, pkg.path);
    if (problem) problems.push(`${name} ${entry.label}: ${problem}`);
  }
}

if (problems.length > 0) {
  console.error(`dist load: ${problems.length} of ${checked} built entries fail to load\n`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`dist load: ${checked} built entries of ${pkgs.length} public packages load`);
