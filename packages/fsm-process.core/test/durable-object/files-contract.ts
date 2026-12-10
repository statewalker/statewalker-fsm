// What the SQLite run store must do as a FilesApi (webrun-vcs uses all of it), as runner-neutral
// cases. They pass on @statewalker/webrun-files-mem in Node (files-contract.test.ts), which keeps
// the cases honest, and on the SQLite store in workerd (test/workerd).
import type { RunStore } from "../../src/core/index.ts";

type Info = { name: string; path: string; kind: "file" | "directory" };
type Stats = { kind: "file"; size: number; lastModified: number } | { kind: "directory" };

/** The FilesApi the run store's files are (the part RunFiles leaves out included). */
export type FullFiles = RunStore["files"] & {
  mkdir(path: string): Promise<void>;
  stats(path: string): Promise<Stats | undefined>;
  list(path: string, options?: { recursive?: boolean; after?: string }): AsyncIterable<Info>;
  move(source: string, target: string): Promise<boolean>;
  copy(source: string, target: string): Promise<boolean>;
};

export type ContractSubject = { files: FullFiles; append?: RunStore["append"] };
export type ContractCase = { name: string; run(subject: ContractSubject): Promise<void> };

const enc = new TextEncoder();
const dec = new TextDecoder();

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const json = (v: unknown) => JSON.stringify(v);

async function bytesOf(
  files: FullFiles,
  path: string,
  options?: { start?: number; length?: number },
) {
  const parts: Uint8Array[] = [];
  for await (const part of files.read(path, options)) parts.push(part);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
const textOf = async (files: FullFiles, path: string) => dec.decode(await bytesOf(files, path));
const put = (files: FullFiles, path: string, text: string) => files.write(path, [enc.encode(text)]);

async function listed(
  files: FullFiles,
  path: string,
  options?: { recursive?: boolean; after?: string },
) {
  const out: string[] = [];
  for await (const e of files.list(path, options)) out.push(`${e.kind[0]}:${e.path}:${e.name}`);
  return out;
}

/** `size` bytes, each its position modulo 251 (so a shifted range reads differently). */
function pattern(size: number, from = 0) {
  const out = new Uint8Array(size);
  for (let i = 0; i < size; i++) out[i] = (from + i) % 251;
  return out;
}
const same = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

export const filesContract: ContractCase[] = [
  {
    name: "a write reads back, and a second write replaces it",
    async run({ files }) {
      await put(files, "/a.txt", "one");
      check((await textOf(files, "/a.txt")) === "one", "reads back");
      await put(files, "/a.txt", "two!");
      check((await textOf(files, "/a.txt")) === "two!", "replaced");
      const stats = await files.stats("/a.txt");
      check(stats?.kind === "file" && stats.size === 4, `stats: ${json(stats)}`);
      check(stats.lastModified > 0, "lastModified is set");
    },
  },
  {
    name: "a write creates its parent directories",
    async run({ files }) {
      await put(files, "/r/x/y/f.txt", "f");
      check(await files.exists("/r/x"), "the parent exists");
      check((await files.stats("/r/x/y"))?.kind === "directory", "it is a directory");
      check(
        json(await listed(files, "/r")) === json(["d:/r/x:x"]),
        `non-recursive: ${json(await listed(files, "/r"))}`,
      );
    },
  },
  {
    name: "lists in path order, recursively too, and resumes after a path",
    async run({ files }) {
      for (const p of ["/l/b.txt", "/l/a/z.txt", "/l/a-b.txt", "/l/a/c/d.txt", "/l/A.txt"]) {
        await put(files, p, p);
      }
      const flat = await listed(files, "/l");
      check(
        json(flat) ===
          json(["f:/l/A.txt:A.txt", "d:/l/a:a", "f:/l/a-b.txt:a-b.txt", "f:/l/b.txt:b.txt"]),
        `non-recursive: ${json(flat)}`,
      );
      const deep = await listed(files, "/l", { recursive: true });
      check(
        json(deep) ===
          json([
            "f:/l/A.txt:A.txt",
            "d:/l/a:a",
            "f:/l/a-b.txt:a-b.txt",
            "d:/l/a/c:c",
            "f:/l/a/c/d.txt:d.txt",
            "f:/l/a/z.txt:z.txt",
            "f:/l/b.txt:b.txt",
          ]),
        `recursive: ${json(deep)}`,
      );
      const rest = await listed(files, "/l", { recursive: true, after: "/l/a/c/d.txt" });
      check(
        json(rest) === json(["f:/l/a/z.txt:z.txt", "f:/l/b.txt:b.txt"]),
        `after: ${json(rest)}`,
      );
      check(json(await listed(files, "/missing")) === "[]", "a missing directory lists nothing");
      check(json(await listed(files, "/l/b.txt")) === "[]", "a file lists nothing");
    },
  },
  {
    name: "mkdir makes an empty directory; remove takes a subtree",
    async run({ files }) {
      await files.mkdir("/e/f");
      check(await files.exists("/e/f"), "the directory exists");
      check(json(await listed(files, "/e/f")) === "[]", "it is empty");
      await put(files, "/e/f/g.txt", "g");
      check(await files.remove("/e"), "a directory is removed");
      check(!(await files.exists("/e/f/g.txt")), "with what is under it");
      check(!(await files.exists("/e")), "and itself");
      check(!(await files.remove("/e")), "a missing path is not removed");
      await put(files, "/e2/h.txt", "h");
      check(await files.remove("/e2/h.txt"), "a file is removed");
      check(await files.exists("/e2"), "its directory stays");
      check(!(await files.exists("/e2/h.txt")), "the file is gone");
    },
  },
  {
    name: "ranged reads of a file larger than a SQLite value",
    async run({ files }) {
      const size = 3 * 1024 * 1024 + 17;
      const data = pattern(size);
      // Written in uneven parts, as a stream.
      await files.write(
        "/big.bin",
        (async function* () {
          for (let at = 0; at < size; at += 300_001) yield data.subarray(at, at + 300_001);
        })(),
      );
      check((await files.stats("/big.bin"))?.kind === "file", "it exists");
      check(same(await bytesOf(files, "/big.bin"), data), "it reads back whole");
      for (const [start, length] of [
        [0, 10],
        [262_143, 3],
        [1_000_000, 700_000],
        [size - 5, 100],
      ]) {
        const got = await bytesOf(files, "/big.bin", { start, length });
        check(
          same(got, data.subarray(start, start + length)),
          `range ${start}+${length}: ${got.length} bytes`,
        );
      }
      check((await bytesOf(files, "/big.bin", { start: size + 1 })).length === 0, "past the end");
    },
  },
  {
    name: "a write that fails part way leaves the file as it was",
    async run({ files }) {
      await put(files, "/w.txt", "before");
      let failed = false;
      try {
        await files.write(
          "/w.txt",
          (async function* () {
            yield enc.encode("half");
            throw new Error("the source broke");
          })(),
        );
      } catch {
        failed = true;
      }
      check(failed, "the write fails");
      check((await textOf(files, "/w.txt")) === "before", "the old content stays");
      let failedNew = false;
      try {
        await files.write(
          "/n/new.txt",
          (async function* () {
            yield enc.encode("half");
            throw new Error("the source broke");
          })(),
        );
      } catch {
        failedNew = true;
      }
      check(failedNew && !(await files.exists("/n/new.txt")), "a new file is not created");
    },
  },
  {
    name: "move renames a file or a directory with its subtree, replacing a file",
    async run({ files }) {
      await put(files, "/m/a.txt", "a");
      await put(files, "/m/b.txt", "b");
      check(await files.move("/m/a.txt", "/m/b.txt"), "a file moves over another");
      check(!(await files.exists("/m/a.txt")), "the source is gone");
      check((await textOf(files, "/m/b.txt")) === "a", "the target has the source's content");
      await put(files, "/m/d/x/y.txt", "y");
      check(await files.move("/m/d", "/m2/d"), "a directory moves");
      check((await textOf(files, "/m2/d/x/y.txt")) === "y", "with its subtree");
      check(!(await files.exists("/m/d")), "the source directory is gone");
      check(!(await files.move("/m/none", "/m/other")), "a missing source does not move");
    },
  },
  {
    name: "move refuses, changing nothing, onto a directory, onto a file of another kind, below a file, or to the root",
    async run({ files }) {
      await put(files, "/v/file.txt", "f");
      await put(files, "/v/d/z.txt", "z");
      await files.mkdir("/v/empty");
      await put(files, "/v/c/a.txt", "a");
      const before = await listed(files, "/", { recursive: true });
      check(!(await files.move("/v/file.txt", "/v/d")), "a file onto a non-empty directory");
      check(!(await files.move("/v/file.txt", "/v/empty")), "a file onto an empty directory");
      check(!(await files.move("/v/d", "/v/file.txt")), "a directory onto a file");
      check(!(await files.move("/v/c", "/v/d")), "a directory onto a non-empty directory");
      check(!(await files.move("/v/c/a.txt", "/v/file.txt/a.txt")), "a target below a file");
      check(!(await files.move("/v/c", "/")), "the root as the target");
      const after = await listed(files, "/", { recursive: true });
      check(json(after) === json(before), `nothing changed: ${json(after)}`);
    },
  },
  {
    name: "copy of a directory onto a directory merges into it",
    async run({ files }) {
      await put(files, "/k/src/a.txt", "a");
      await put(files, "/k/src/sub/b.txt", "b");
      await put(files, "/k/dst/old.txt", "old");
      await put(files, "/k/dst/a.txt", "was");
      check(await files.copy("/k/src", "/k/dst"), "it copies");
      check((await textOf(files, "/k/dst/old.txt")) === "old", "the target's own file stays");
      check((await textOf(files, "/k/dst/a.txt")) === "a", "a file of the same name is replaced");
      check((await textOf(files, "/k/dst/sub/b.txt")) === "b", "subfolders are copied");
    },
  },
  {
    name: "copy copies a file or a directory",
    async run({ files }) {
      await put(files, "/c/a.txt", "a");
      await put(files, "/c/d/b.txt", "b");
      check(await files.copy("/c/a.txt", "/c2/a.txt"), "a file copies");
      check(await files.copy("/c/d", "/c3"), "a directory copies");
      check((await textOf(files, "/c2/a.txt")) === "a", "the file's copy");
      check((await textOf(files, "/c3/b.txt")) === "b", "the directory's copy");
      await put(files, "/c/a.txt", "changed");
      check((await textOf(files, "/c2/a.txt")) === "a", "a copy does not follow its source");
      check(!(await files.copy("/c/none", "/c4")), "a missing source does not copy");
    },
  },
  {
    name: "append grows a file, across many small and some large appends",
    async run({ files, append }) {
      if (!append) return;
      const lines: string[] = [];
      for (let i = 0; i < 500; i++) {
        const line = `{"n":${i},"pad":"${"x".repeat(i % 90)}"}\n`;
        lines.push(line);
        await append("/log/a.jsonl", enc.encode(line));
      }
      const big = pattern(600_000);
      await append("/log/a.jsonl", big);
      await append("/log/a.jsonl", enc.encode("tail\n"));
      const all = await bytesOf(files, "/log/a.jsonl");
      const head = enc.encode(lines.join(""));
      check(all.length === head.length + big.length + 5, `size ${all.length}`);
      check(same(all.subarray(0, head.length), head), "the lines read back in order");
      check(same(all.subarray(head.length, head.length + big.length), big), "the large append");
      check(dec.decode(all.subarray(all.length - 5)) === "tail\n", "the tail");
      const stats = await files.stats("/log/a.jsonl");
      check(stats?.kind === "file" && stats.size === all.length, `stats: ${json(stats)}`);
      const mid = await bytesOf(files, "/log/a.jsonl", { start: head.length - 3, length: 6 });
      check(same(mid, all.subarray(head.length - 3, head.length + 3)), "a range across appends");
    },
  },
];
