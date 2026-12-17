// What an archive store's files must do for archive.ts (statewalker/statewalker-fsm#451), as
// runner-neutral cases: a bundle written as it is made (several parts), its stored length checked
// by a range read of its last byte, the LFS objects listed from their folder, and a run's archive
// removed. They run in workerd on the object's SQLite folder and on R2 (test/workerd), and on
// memory files in Node (archive-store.test.ts).
import type { ArchiveStore } from "../../src/history/index.ts";

export type ArchiveCase = { name: string; run(store: ArchiveStore): Promise<void> };

const MIB = 1024 * 1024;
const enc = new TextEncoder();

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/** The byte at offset `i` of the test content: a pattern no part boundary lines up with. */
const byteAt = (i: number) => (i * 31 + (i >> 13)) & 0xff;

/** `length` bytes from offset `at`, in chunks of `chunk` bytes. */
function* content(length: number, chunk: number): Generator<Uint8Array> {
  for (let at = 0; at < length; at += chunk) {
    const out = new Uint8Array(Math.min(chunk, length - at));
    for (let i = 0; i < out.length; i++) out[i] = byteAt(at + i);
    yield out;
  }
}

async function read(
  store: ArchiveStore,
  path: string,
  range?: { start?: number; length?: number },
) {
  const parts: Uint8Array[] = [];
  for await (const part of store.files.read(path, range)) parts.push(part);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const text = async (store: ArchiveStore, path: string) =>
  new TextDecoder().decode(await read(store, path));

async function listed(store: ArchiveStore, path: string, recursive = false) {
  const out: string[] = [];
  for await (const e of store.files.list(path, { recursive })) {
    out.push(`${e.kind === "directory" ? "d" : "f"} ${e.path} ${e.name}`);
  }
  return out.sort();
}

export const archiveStoreContract: ArchiveCase[] = [
  {
    name: "a write of several parts reads back whole, and in ranges",
    async run(store) {
      // 11 MiB and 3 bytes in chunks of 700 KiB and 1 byte: more than two 5 MiB parts.
      const length = 11 * MIB + 3;
      await store.files.write("/runs/r1.bundle", content(length, 700 * 1024 + 1));
      const whole = await read(store, "/runs/r1.bundle");
      check(whole.length === length, `read ${whole.length} bytes of ${length}`);
      for (let i = 0; i < length; i += 4093) {
        check(whole[i] === byteAt(i), `byte ${i} is ${whole[i]}, not ${byteAt(i)}`);
      }
      // What archive.ts checks a stored length by: the last byte, and none after it.
      const last = await read(store, "/runs/r1.bundle", { start: length - 1, length: 2 });
      check(last.length === 1 && last[0] === byteAt(length - 1), `last byte: ${last.join(",")}`);
      const across = await read(store, "/runs/r1.bundle", { start: 5 * MIB - 2, length: 4 });
      const want = [0, 1, 2, 3].map((i) => byteAt(5 * MIB - 2 + i));
      check(across.join(",") === want.join(","), `across a part: ${across.join(",")}`);
      const past = await read(store, "/runs/r1.bundle", { start: length, length: 2 });
      check(past.length === 0, `past the end: ${past.length} bytes`);
    },
  },
  {
    name: "a small write is one file, and a write again replaces it",
    async run(store) {
      await store.files.write("/runs/r1.bundle", [enc.encode("abc")]);
      await store.files.write("/runs/r1.bundle", [enc.encode("d"), enc.encode("e")]);
      check((await text(store, "/runs/r1.bundle")) === "de", "rewritten");
      await store.files.write("/runs/empty.bundle", []);
      check(await store.files.exists("/runs/empty.bundle"), "an empty file is there");
      check((await read(store, "/runs/empty.bundle")).length === 0, "an empty file reads empty");
    },
  },
  {
    name: "lists a folder's files and folders, and its whole tree",
    async run(store) {
      for (const path of [
        "/runs/r1.bundle",
        "/runs/r1.lfs/aa",
        "/runs/r1.lfs/bb",
        "/runs/r2.bundle",
      ]) {
        await store.files.write(path, [enc.encode(path)]);
      }
      const top = await listed(store, "/runs");
      check(
        top.join("|") ===
          ["d /runs/r1.lfs r1.lfs", "f /runs/r1.bundle r1.bundle", "f /runs/r2.bundle r2.bundle"]
            .sort()
            .join("|"),
        `listed ${top.join("|")}`,
      );
      const lfs = await listed(store, "/runs/r1.lfs");
      check(
        lfs.join("|") === "f /runs/r1.lfs/aa aa|f /runs/r1.lfs/bb bb",
        `listed ${lfs.join("|")}`,
      );
      const tree = await listed(store, "/", true);
      for (const want of ["d /runs runs", "d /runs/r1.lfs r1.lfs", "f /runs/r1.lfs/aa aa"]) {
        check(tree.includes(want), `the tree has no ${want}: ${tree.join("|")}`);
      }
      check((await listed(store, "/runs/r9.lfs")).length === 0, "a missing folder lists nothing");
      check((await text(store, "/runs/r1.lfs/bb")) === "/runs/r1.lfs/bb", "read from a folder");
    },
  },
  {
    name: "tells a file and a folder from a missing path, and removes each",
    async run(store) {
      await store.files.write("/runs/r1.bundle", [enc.encode("b")]);
      await store.files.write("/runs/r1.lfs/aa", [enc.encode("a")]);
      await store.files.write("/runs/r1.lfs/bb", [enc.encode("b")]);
      check(await store.files.exists("/runs/r1.bundle"), "the file is there");
      check(await store.files.exists("/runs/r1.lfs"), "the folder is there");
      check(!(await store.files.exists("/runs/r1")), "a missing path is not");
      check(await store.files.remove("/runs/r1.lfs"), "the folder is removed");
      check(!(await store.files.exists("/runs/r1.lfs")), "the folder is gone");
      check(!(await store.files.exists("/runs/r1.lfs/aa")), "its files are gone");
      check(await store.files.exists("/runs/r1.bundle"), "the file beside it stays");
      check(await store.files.remove("/runs/r1.bundle"), "the file is removed");
      check(!(await store.files.exists("/runs/r1.bundle")), "the file is gone");
      check(!(await store.files.remove("/runs/r1.bundle")), "a missing path is not removed");
    },
  },
];
