// PROTOTYPE (#687, triggers). The KV port on OPFS: `file:/…` keys are real files under `files/`
// (another tab or tool may write them), every other key is one file in `data/` (name encoded).
import type { KvPort } from "../kv.ts";

async function dirAt(root: FileSystemDirectoryHandle, parts: string[], create: boolean) {
  let d = root;
  for (const p of parts) d = await d.getDirectoryHandle(p, { create });
  return d;
}
const enc = (k: string) => encodeURIComponent(k);

export function opfsKv(root: FileSystemDirectoryHandle): KvPort {
  const split = (key: string) => {
    if (key.startsWith("file:/")) {
      const parts = ["files", ...key.slice(6).split("/")];
      return { parts: parts.slice(0, -1), name: parts.at(-1) as string };
    }
    return { parts: ["data"], name: enc(key) };
  };
  return {
    async get(key) {
      const { parts, name } = split(key);
      try {
        const d = await dirAt(root, parts, false);
        return await (await (await d.getFileHandle(name)).getFile()).text();
      } catch {
        return undefined;
      }
    },
    async list(prefix) {
      const isFile = prefix.startsWith("file:/");
      const parts = isFile ? ["files", ...prefix.slice(6).split("/").filter(Boolean)] : ["data"];
      let d: FileSystemDirectoryHandle;
      try {
        d = await dirAt(root, parts, false);
      } catch {
        return [];
      }
      const out = [];
      for await (const [name, h] of d as unknown as AsyncIterable<[string, FileSystemHandle]>) {
        if (h.kind !== "file") continue;
        const key = isFile ? `${prefix}${name}` : decodeURIComponent(name);
        if (!key.startsWith(prefix) || key.slice(prefix.length).includes("/")) continue;
        const f = await (h as FileSystemFileHandle).getFile();
        out.push({ key, version: `${f.lastModified}-${f.size}` });
      }
      return out.sort((a, b) => (a.key < b.key ? -1 : 1));
    },
    async batch(ops) {
      for (const op of ops) {
        const { parts, name } = split(op.key);
        const d = await dirAt(root, parts, true);
        if (op.value === undefined) await d.removeEntry(name).catch(() => {});
        else {
          const w = await (await d.getFileHandle(name, { create: true })).createWritable();
          await w.write(op.value);
          await w.close();
        }
      }
    },
  };
}
