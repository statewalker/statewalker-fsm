import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { readSources } from "../module-graph/check.ts";
import type { FormatManifest } from "./check.ts";

/**
 * The sources the format guard reads: this package's `src/` (keyed `src/…`) and each of the
 * manifest's `formatPlaces` outside it (keyed by their path from the repository root; a `*`
 * segment stands for every folder there).
 */
export function readFormatSources(
  packageRoot: string,
  manifest: FormatManifest,
): Record<string, string> {
  const repo = join(packageRoot, "..", "..");
  const out = readSources(packageRoot);
  for (const place of Object.keys(manifest.formatPlaces ?? {})) {
    for (const folder of expand(repo, place.split("/"))) {
      Object.assign(out, readSources(packageRoot, join(repo, folder), repo));
    }
  }
  return out;
}

/** The folders a place names under `repo`, its `*` segments expanded. */
function expand(repo: string, segments: string[], prefix = ""): string[] {
  if (segments.length === 0) return existsSync(join(repo, prefix)) ? [prefix] : [];
  const [head, ...rest] = segments;
  const at = (name: string) => (prefix ? `${prefix}/${name}` : name);
  if (head !== "*") return expand(repo, rest, at(head));
  const dir = join(repo, prefix);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
    .flatMap((name) => expand(repo, rest, at(name)));
}
