// PROTOTYPE (#687, triggers). The KV port on Node: `file:/…` keys are real files under
// `<dir>/files` (so another tool can drop one in), every other key is in `<dir>/data.json`
// (rewritten whole, through a rename). Not atomic across the two: the real store (history) is.
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { KvPort } from "../kv.ts";

export function nodeKv(dir: string): KvPort {
  const files = join(dir, "files");
  const json = join(dir, "data.json");
  const isFile = (k: string) => k.startsWith("file:/");
  const fsPath = (k: string) => join(files, k.slice("file:/".length));
  const load = async (): Promise<Record<string, { v: string; n: number }>> => {
    try {
      return JSON.parse(await readFile(json, "utf8"));
    } catch {
      return {};
    }
  };
  return {
    async get(key) {
      if (isFile(key)) return readFile(fsPath(key), "utf8").catch(() => undefined);
      return (await load())[key]?.v;
    },
    async list(prefix) {
      if (isFile(prefix)) {
        const folder = fsPath(prefix);
        const names = await readdir(folder, { withFileTypes: true }).catch(() => []);
        const out = [];
        for (const d of names) {
          if (!d.isFile()) continue;
          const s = await stat(join(folder, d.name));
          out.push({ key: `${prefix}${d.name}`, version: `${s.mtimeMs}-${s.size}` });
        }
        return out.sort((a, b) => (a.key < b.key ? -1 : 1));
      }
      const data = await load();
      return Object.keys(data)
        .filter((k) => k.startsWith(prefix) && !k.slice(prefix.length).includes("/"))
        .sort()
        .map((key) => ({ key, version: String(data[key].n) }));
    },
    async batch(ops) {
      const data = await load();
      let touched = false;
      for (const op of ops) {
        if (isFile(op.key)) {
          const p = fsPath(op.key);
          if (op.value === undefined) await rm(p, { force: true });
          else {
            await mkdir(dirname(p), { recursive: true });
            await writeFile(p, op.value);
          }
        } else {
          touched = true;
          if (op.value === undefined) delete data[op.key];
          else data[op.key] = { v: op.value, n: (data[op.key]?.n ?? 0) + 1 };
        }
      }
      if (touched) {
        await mkdir(dir, { recursive: true });
        await writeFile(`${json}.tmp`, JSON.stringify(data));
        await rename(`${json}.tmp`, json);
      }
    },
  };
}
