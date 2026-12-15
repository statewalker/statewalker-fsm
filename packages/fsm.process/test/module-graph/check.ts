import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, posix, relative } from "node:path";
import { scanImports } from "../../src/definitions/sources.ts";

export type ModuleSpec = {
  /** A folder (`src/core`) or a single file (`src/index.ts`), relative to the package. */
  path: string;
  /** Modules this one may import, always through their `index.ts`. */
  imports: string[];
  /** Outside npm packages this module may import. */
  dependencies: string[];
  /** True for the modules that may import `node:*`. */
  node?: boolean;
};

export type ModuleManifest = { modules: Record<string, ModuleSpec> };

export type GraphIssue = {
  kind:
    | "edge"
    | "index"
    | "dependency"
    | "package"
    | "node"
    | "unlisted"
    | "unresolved"
    | "dynamic";
  file: string;
  specifier?: string;
  message: string;
};

/**
 * Every `.ts` and `.tsx` file under `folder` (by default the package's `src/`), keyed by its path
 * relative to `base` (by default the package).
 */
export function readSources(
  packageRoot: string,
  folder = join(packageRoot, "src"),
  base = packageRoot,
): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.tsx?$/.test(name)) {
        out[relative(base, full).split("\\").join("/")] = readFileSync(full, "utf8");
      }
    }
  };
  walk(folder);
  return out;
}

/** The module specifiers a source file imports, in order of appearance. */
export function importsOf(text: string): string[] {
  return scanImports(text).map((ref) => ref.specifier);
}

function packageName(specifier: string): string {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function moduleOf(manifest: ModuleManifest, file: string): string | undefined {
  let best: string | undefined;
  let bestLength = -1;
  for (const [name, spec] of Object.entries(manifest.modules)) {
    const inside = spec.path.endsWith(".ts")
      ? file === spec.path
      : file.startsWith(`${spec.path}/`);
    if (inside && spec.path.length > bestLength) {
      best = name;
      bestLength = spec.path.length;
    }
  }
  return best;
}

function indexOf(spec: ModuleSpec): string {
  return spec.path.endsWith(".ts") ? spec.path : `${spec.path}/index.ts`;
}

/**
 * Checks every import of the given sources against the module manifest: edges between modules
 * (only listed ones, only through the imported module's index), outside npm dependencies (only
 * the module's listed ones, and only those package.json declares), `node:*` imports (only in
 * node modules), and no dynamic import of the package's own files: the bundler would cut the
 * imported module into a chunk of its own that imports back from the chunks holding its
 * dependencies, and the built package throws at load (statewalker-fsm#339).
 */
export function checkModuleGraph(
  manifest: ModuleManifest,
  sources: Record<string, string>,
  options: { packageDependencies?: string[] } = {},
): GraphIssue[] {
  const issues: GraphIssue[] = [];
  for (const [file, text] of Object.entries(sources)) {
    const from = moduleOf(manifest, file);
    if (!from) {
      issues.push({
        kind: "unlisted",
        file,
        message: `${file} belongs to no module of the manifest`,
      });
      continue;
    }
    const spec = manifest.modules[from];
    for (const { specifier, dynamic } of scanImports(text)) {
      if (specifier.startsWith("node:")) {
        if (!spec.node) {
          issues.push({
            kind: "node",
            file,
            specifier,
            message: `module "${from}" may not import ${specifier}: only node modules may`,
          });
        }
        continue;
      }
      if (specifier.startsWith(".")) {
        if (dynamic) {
          issues.push({
            kind: "dynamic",
            file,
            specifier,
            message: `${file} imports ${specifier} dynamically: import the package's own modules statically`,
          });
        }
        const target = posix.normalize(posix.join(posix.dirname(file), specifier));
        const to = moduleOf(manifest, target);
        if (!to) {
          issues.push({
            kind: "unresolved",
            file,
            specifier,
            message: `${specifier} resolves to ${target}, outside every module`,
          });
        } else if (to !== from) {
          if (!spec.imports.includes(to)) {
            issues.push({
              kind: "edge",
              file,
              specifier,
              message: `module "${from}" may not import module "${to}"`,
            });
          } else if (target !== indexOf(manifest.modules[to])) {
            issues.push({
              kind: "index",
              file,
              specifier,
              message: `module "${from}" imports "${to}" through ${target}, not its index`,
            });
          }
        }
        continue;
      }
      const name = packageName(specifier);
      if (!spec.dependencies.includes(name)) {
        issues.push({
          kind: "dependency",
          file,
          specifier,
          message: `module "${from}" does not list the dependency "${name}"`,
        });
      } else if (options.packageDependencies && !options.packageDependencies.includes(name)) {
        issues.push({
          kind: "package",
          file,
          specifier,
          message: `"${name}" is listed for module "${from}" but missing from package.json dependencies`,
        });
      }
    }
  }
  return issues;
}
