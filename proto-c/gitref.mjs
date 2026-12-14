// Reference: write the workload as git loose objects exactly as `git hash-object -w` /
// `git mktree` / `git commit-tree` would (zlib level 1 = core.looseCompression default),
// then hand the repo to the real git CLI for count-objects / repack / gc.
// usage: node gitref.mjs <dir> depth siblings chunkEntries steps every
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { run } from "./workload.mjs";

const [dir, depth, siblings, chunk, steps, every] = process.argv.slice(2);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
execFileSync("git", ["init", "-q", "-b", "main", dir]);
const objdir = path.join(dir, ".git", "objects");
const seen = new Set();
const made = new Set();
let objs = 0;
let rawBytes = 0;
let zBytes = 0;
const types = { blob: 0, tree: 0, commit: 0 };

function write(type, body) {
  const header = Buffer.from(`${type} ${body.length}\0`);
  const full = Buffer.concat([header, body]);
  const id = createHash("sha1").update(full).digest("hex");
  if (seen.has(id)) return id;
  seen.add(id);
  const d = path.join(objdir, id.slice(0, 2));
  if (!made.has(d)) {
    fs.mkdirSync(d, { recursive: true });
    made.add(d);
  }
  const z = zlib.deflateSync(full, { level: 1 });
  fs.writeFileSync(path.join(d, id.slice(2)), z);
  objs++;
  types[type]++;
  rawBytes += full.length;
  zBytes += z.length;
  return id;
}

const store = {
  blob: async (bytes) => write("blob", Buffer.from(bytes)),
  tree: async (entries) => {
    const parts = [];
    for (const e of entries) parts.push(Buffer.from(`${e.mode} ${e.name}\0`), Buffer.from(e.id, "hex"));
    return write("tree", Buffer.concat(parts));
  },
  commit: async ({ tree, parents, ts, message }) => {
    let s = `tree ${tree}\n`;
    for (const p of parents) s += `parent ${p}\n`;
    s += `author Engine <engine@example.org> ${ts} +0000\ncommitter Engine <engine@example.org> ${ts} +0000\n\n${message}`;
    return write("commit", Buffer.from(s));
  },
};

const t0 = process.hrtime.bigint();
const r = await run(store, { depth: +depth, siblings: +siblings, chunkEntries: +chunk }, { steps: +steps, every: +every });
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
fs.writeFileSync(path.join(dir, ".git", "refs", "heads", "main"), `${r.head}\n`);
console.log(
  JSON.stringify({
    kind: "gitref-loose",
    depth: +depth,
    siblings: +siblings,
    chunk: +chunk,
    steps: +steps,
    every: +every,
    commits: r.commits,
    objects: objs,
    types,
    rawBytes,
    zlibBytes: zBytes,
    writeMs: Math.round(ms),
    usPerCommit: Math.round((ms * 1000) / r.commits),
    head: r.head,
  }),
);
