// The CLI agent's working directory. A call's files are a FilesApi view the engine tracks, so the
// agent works in a fresh temporary copy of them; once it is done, every file it added, changed or
// removed is written back through the view (the engine keeps the declared outputs, records them
// and commits them with the step, and undoes the rest). Symbolic links are never followed.
import { createHash } from "node:crypto";
import { lstat, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import type { RunFiles } from "../../core/index.ts";

export type WorkDir = {
  /** The directory's absolute path. */
  path: string;
  /** Writes the agent's changes back through the view. */
  syncBack(): Promise<void>;
  /** Removes the directory. */
  dispose(): Promise<void>;
};

const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

async function bytesOf(files: RunFiles, path: string): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of files.read(path)) {
    chunks.push(chunk);
    size += chunk.length;
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

/** The regular files under `root`, as `/`-separated relative paths. */
async function walk(root: string, dir = root, out: string[] = []): Promise<string[]> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(root, full, out);
    else if (entry.isFile()) out.push(relative(root, full).split(sep).join("/"));
  }
  return out;
}

/**
 * Copies `files` into a new temporary directory (under `parent`, the OS's by default), or into the
 * directory `at`, emptied first: a CLI finds a conversation again only from the directory it had.
 */
export async function materialise(
  files: RunFiles,
  parent = tmpdir(),
  at?: string,
): Promise<WorkDir> {
  if (at) {
    await rm(at, { recursive: true, force: true });
    await mkdir(at, { recursive: true });
  }
  const path = at ?? (await mkdtemp(join(parent, "fsm-agent-")));
  /** The digest of every file as it was copied in. */
  const before = new Map<string, string>();
  try {
    if (await files.exists("/")) {
      for await (const entry of files.list("/", { recursive: true })) {
        if (entry.kind !== "file") continue;
        const rel = entry.path.replace(/^\/+/, "");
        const bytes = await bytesOf(files, `/${rel}`);
        const target = join(path, ...rel.split("/"));
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, bytes);
        before.set(rel, digest(bytes));
      }
    }
  } catch (error) {
    await rm(path, { recursive: true, force: true });
    throw error;
  }
  return {
    path,
    async syncBack() {
      const after = new Set<string>();
      for (const rel of await walk(path)) {
        const full = join(path, ...rel.split("/"));
        if (!(await lstat(full)).isFile()) continue;
        after.add(rel);
        const bytes = new Uint8Array(await readFile(full));
        if (before.get(rel) !== digest(bytes)) await files.write(`/${rel}`, [bytes]);
      }
      for (const rel of before.keys()) {
        if (!after.has(rel)) await files.remove(`/${rel}`);
      }
    },
    dispose: () => rm(path, { recursive: true, force: true }),
  };
}

/** The control files a call gives its agent, by kind, and their names. */
const CONTROL_FILES = {
  prompt: "prompt.md",
  system: "system.md",
  mcpConfig: "mcp.json",
  outputsSchema: "outputs.schema.json",
} as const;
export type ControlFile = keyof typeof CONTROL_FILES;

export type ControlDir = {
  /** Writes a control file (readable by this user only); resolves with its absolute path. */
  write(kind: ControlFile, content: string): Promise<string>;
  /** Removes the directory. */
  dispose(): Promise<void>;
};

/**
 * A private temporary directory, outside the agent's working directory, for the files the call
 * passes the agent by path: its prompt, system prompt, MCP configuration and outputs' schema.
 */
export async function controlDir(parent = tmpdir()): Promise<ControlDir> {
  const path = await mkdtemp(join(parent, "fsm-agent-ctl-"));
  return {
    async write(kind, content) {
      const file = join(path, CONTROL_FILES[kind]);
      await writeFile(file, content, { mode: 0o600 });
      return file;
    },
    dispose: () => rm(path, { recursive: true, force: true }),
  };
}
