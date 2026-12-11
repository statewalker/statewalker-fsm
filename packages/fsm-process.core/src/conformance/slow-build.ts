// THROWAWAY (statewalker-fsm#195 proof, never merged): deliberately slower builds, by SCALE_SLOW.
// cpu: a fixed amount of hashing per store write or append (CPU only, same work counts).
// io: every write and append done twice (twice the store work).
import { createHash } from "node:crypto";
import type { RunStore } from "../core/index.ts";

const slow = process.env.SCALE_SLOW;
const burn = () => {
  let h: Uint8Array = new Uint8Array(1024).fill(7);
  for (let i = 0; i < 100; i++) h = createHash("sha256").update(h).digest();
};

export function slowBuild(store: RunStore): RunStore {
  if (slow !== "cpu" && slow !== "io") return store;
  const files = store.files;
  const write: typeof files.write = async (path, content) => {
    const parts: Uint8Array[] = [];
    for await (const p of content) parts.push(p);
    if (slow === "cpu") burn();
    await files.write(path, parts);
    if (slow === "io") await files.write(`/__twin__${path}`, parts);
  };
  const wrapped = new Proxy(files, {
    get: (target, prop, receiver) => (prop === "write" ? write : Reflect.get(target, prop, receiver)),
  });
  const append = store.append?.bind(store);
  return {
    files: wrapped,
    ...(append
      ? {
          async append(path: string, bytes: Uint8Array) {
            if (slow === "cpu") burn();
            await append(path, bytes);
            if (slow === "io") await append(`/__twin__${path}`, bytes);
          },
        }
      : {}),
  };
}
