#!/usr/bin/env node
// The integration job's one step that differs from an ordinary install: the statewalker-shared
// packages this workspace pins (in pnpm-workspace.yaml, at a commit or an npm range) are replaced
// by the ones built from a checkout of statewalker-shared and packed as npm would receive them.
// Packing rewrites their `workspace:` and `catalog:` specs, and the tarballs install like any
// npm package: their dependencies (React above all) resolve once, in this workspace.
//
//   node scripts/integration/shared-source.mjs <statewalker-shared checkout> <tarball folder>
//
// It builds and packs the packages, then rewrites ./pnpm-workspace.yaml; run
// `pnpm install --no-frozen-lockfile` after it. Tests: node --test scripts/integration/*.test.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SHARED_NAME = /@statewalker\/shared-[\w.-]+/g;

const depsOf = (m) =>
  Object.keys({ ...m.dependencies, ...m.peerDependencies, ...m.optionalDependencies });

/** The statewalker-shared packages the workspace names, with their statewalker-shared dependencies, sorted. */
export function sharedClosure(workspaceYaml, manifests) {
  const byName = new Map(manifests.map((m) => [m.name, m]));
  const out = new Set();
  const visit = (name) => {
    if (out.has(name) || !byName.has(name)) return;
    out.add(name);
    for (const d of depsOf(byName.get(name))) visit(d);
  };
  const named = new Set(workspaceYaml.match(SHARED_NAME) ?? []);
  // A package the workspace pins that the checkout lacks would keep its pin: the job would test
  // the pinned version while reporting the checkout's.
  const missing = [...named].filter((name) => !byName.has(name));
  if (missing.length) {
    throw new Error(`not in the statewalker-shared checkout: ${missing.join(", ")}`);
  }
  for (const name of named) visit(name);
  return [...out].sort();
}

/**
 * pnpm-workspace.yaml with an override per package (name -> tarball path). The overrides that pin
 * one of those packages, alone or as another one's dependency, are dropped; every other line stays.
 */
export function withSharedOverrides(workspaceYaml, tarballs) {
  const names = Object.keys(tarballs);
  if (names.length === 0) throw new Error("no statewalker-shared package to replace");
  const pinsOne = (line) => {
    const key = line.match(/^ {2}"([^"]+)":/)?.[1];
    if (!key) return false;
    const parts = key.split(">");
    return names.includes(parts[parts.length - 1]);
  };
  const lines = workspaceYaml.split("\n");
  const start = lines.indexOf("overrides:");
  const added = names.map((n) => `  "${n}": file:${tarballs[n]}`);
  if (start < 0) {
    const text = workspaceYaml.endsWith("\n") ? workspaceYaml : `${workspaceYaml}\n`;
    return `${text}\noverrides:\n${added.join("\n")}\n`;
  }
  let end = start + 1;
  while (end < lines.length && (lines[end].startsWith(" ") || lines[end] === "")) end++;
  const section = lines.slice(start + 1, end).filter((l) => !pinsOne(l));
  return [...lines.slice(0, start + 1), ...added, ...section, ...lines.slice(end)].join("\n");
}

function main([checkout, outDir]) {
  if (!checkout || !outDir) {
    console.error("usage: shared-source.mjs <statewalker-shared checkout> <tarball folder>");
    process.exit(2);
  }
  const root = resolve(checkout);
  const out = resolve(outDir);
  const manifests = readdirSync(join(root, "packages"), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .flatMap((e) => {
      try {
        const dir = join(root, "packages", e.name);
        return [{ ...JSON.parse(readFileSync(join(dir, "package.json"), "utf8")), dir }];
      } catch {
        return [];
      }
    });
  const workspace = readFileSync("pnpm-workspace.yaml", "utf8");
  const names = sharedClosure(workspace, manifests);
  const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit" });
  // Built in dependency order (pnpm runs filtered packages topologically).
  run("pnpm", [...names.flatMap((n) => ["--filter", n]), "run", "build"], root);
  mkdirSync(out, { recursive: true });
  const tarballs = {};
  for (const name of names) {
    const { dir, version } = manifests.find((m) => m.name === name);
    run("pnpm", ["pack", "--pack-destination", out], dir);
    tarballs[name] = join(out, `${name.slice(1).replace("/", "-")}-${version}.tgz`);
  }
  writeFileSync("pnpm-workspace.yaml", withSharedOverrides(workspace, tarballs));
  console.log(`statewalker-shared from ${root}: ${names.join(", ")}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
