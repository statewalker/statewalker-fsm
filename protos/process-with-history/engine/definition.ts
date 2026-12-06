// Identifies a process definition: a content hash of its folder (what decides behaviour) and, when
// the folder is in git, the repository, commit and tree it comes from. A dump records this
// reference; a restored run compares it with the definition it is given.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { DefinitionRef } from "../contract/context.ts";
import type { ProcessDefinition } from "./types.ts";

/** Folders of a process that are not its definition. */
const NOT_DEFINITION = new Set(["examples", "node_modules", ".git"]);

export function definitionFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) {
        if (!NOT_DEFINITION.has(name)) walk(full);
      } else out.push(relative(dir, full).split("\\").join("/"));
    }
  };
  walk(dir);
  return out;
}

export function definitionHash(dir: string): string {
  const h = createHash("sha1");
  for (const file of definitionFiles(dir))
    h.update(file)
      .update("\0")
      .update(readFileSync(join(dir, file)))
      .update("\0");
  return h.digest("hex");
}

export function definitionVersion(def: ProcessDefinition): number {
  const v = (def.config as { version?: unknown }).version;
  return typeof v === "number" ? v : 1;
}

function git(cwd: string, ...args: string[]): string | undefined {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return undefined;
  }
}

export function definitionRef(def: ProcessDefinition): DefinitionRef {
  const ref: DefinitionRef = {
    name: def.name,
    version: definitionVersion(def),
    hash: definitionHash(def.dir),
  };
  const top = git(def.dir, "rev-parse", "--show-toplevel");
  const commit = top && git(def.dir, "rev-parse", "HEAD");
  if (top && commit) {
    const path = relative(top, def.dir).split("\\").join("/") || ".";
    const dirty =
      (git(
        top,
        "status",
        "--porcelain",
        "--",
        ...definitionFiles(def.dir).map((f) => join(path, f)),
      ) ?? "") !== "";
    const tracked =
      git(top, "ls-files", "--error-unmatch", join(path, "process.fsm.json")) !== undefined;
    if (tracked)
      ref.git = {
        repo: git(top, "config", "--get", "remote.origin.url") ?? top,
        commit,
        tree: git(top, "rev-parse", `HEAD:${path}`),
        path,
        dirty,
      };
  }
  return ref;
}

/** True when the reference alone can bring the definition back: committed, clean, in git. */
export function reproducibleFromGit(ref: DefinitionRef): boolean {
  return !!ref.git && !ref.git.dirty;
}

/** Copy the definition (no examples) into a folder, replacing what was there. */
export function copyDefinition(dir: string, target: string): void {
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  for (const file of definitionFiles(dir)) cpSync(join(dir, file), join(target, file));
}
