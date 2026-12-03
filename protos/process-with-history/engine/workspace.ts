// The workspace: the docset's directory, the files stages read and write, and the process
// variables (.process/vars.json).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve } from "node:path";

export class Workspace {
  readonly root: string;
  constructor(root: string) {
    this.root = resolve(root);
    mkdirSync(this.root, { recursive: true });
  }

  abs(path: string): string {
    const p = resolve(this.root, path);
    const rel = relative(this.root, p);
    if (rel.startsWith("..")) throw new Error(`Path outside the workspace: ${path}`);
    return p;
  }

  exists(path: string): boolean {
    return existsSync(this.abs(path));
  }

  readText(path: string): string | undefined {
    const p = this.abs(path);
    return existsSync(p) && statSync(p).isFile() ? readFileSync(p, "utf8") : undefined;
  }

  /** Parsed JSON, `undefined` when the file is missing, `{ __error }` when it does not parse. */
  readJson<T = unknown>(path: string): T | undefined {
    const text = this.readText(path);
    if (text === undefined) return undefined;
    try {
      return JSON.parse(text) as T;
    } catch (error) {
      return { __error: String(error) } as T;
    }
  }

  writeText(path: string, content: string): void {
    const p = this.abs(path);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }

  writeJson(path: string, value: unknown): void {
    this.writeText(path, `${JSON.stringify(value, null, 2)}\n`);
  }

  /** Files matching a pattern whose last segment may hold `*` (relative paths, sorted). */
  glob(pattern: string): string[] {
    const dir = posix.dirname(pattern);
    const base = posix.basename(pattern);
    if (!base.includes("*")) return this.exists(pattern) ? [pattern] : [];
    const absDir = this.abs(dir);
    if (!existsSync(absDir)) return [];
    const re = globToRegExp(base);
    return readdirSync(absDir)
      .filter((name) => re.test(name) && statSync(join(absDir, name)).isFile())
      .sort()
      .map((name) => (dir === "." ? name : `${dir}/${name}`));
  }

  /** Content hash and modification time: a rewrite with the same content still counts as written. */
  hash(path: string): string | undefined {
    const p = this.abs(path);
    if (!existsSync(p)) return undefined;
    return `${createHash("sha1").update(readFileSync(p)).digest("hex")}:${statSync(p).mtimeMs}`;
  }

  readVars(): Record<string, unknown> {
    const vars = this.readJson<Record<string, unknown>>(".process/vars.json");
    return vars && !("__error" in vars) ? vars : {};
  }

  writeVars(vars: Record<string, unknown>): void {
    this.writeJson(".process/vars.json", vars);
  }
}

/** `*` matches any run of characters except `/`. */
export function globToRegExp(pattern: string): RegExp {
  const escaped = pattern.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${escaped.join("[^/]*")}$`);
}
