// PROTOTYPE (statewalker-fsm#195): a short fixed workload that measures how fast this runner is
// right now, with the same mix as the scale scenario: JSON and hashing in JavaScript, promise
// churn, and many small synchronous file calls in a temporary folder the way nodeRunStore makes
// them (appends to log chunks kept open, small files written whole through a temporary and a
// rename, reads through the thread pool).
import { createHash, randomBytes } from "node:crypto";
import {
  closeSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  renameSync,
  rmSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** One pass of the workload; its wall time (ms). */
export async function calibrateOnce(rounds = 4_000): Promise<number> {
  const dir = mkdtempSync(join(tmpdir(), "fsm-calib-"));
  const fds = new Map<string, number>();
  const begin = performance.now();
  try {
    const salt = randomBytes(8).toString("hex");
    let last = "";
    const snapshot = Array.from({ length: 40 }, (_, j) => ({
      key: `inst-${j}`,
      state: ["Spread", "Loop", "Work"][j % 3],
      visit: j,
      vars: { a: j, b: `value ${j}`, c: [j, j * 2, j * 3] },
    }));
    for (let i = 0; i < rounds; i++) {
      // An entry: built, serialized, hashed, parsed back (the engine's record path).
      const entry = {
        stamp: `${salt}-${i.toString(36).padStart(8, "0")}`,
        instance: `root.${i % 1000}`,
        state: ["Spread", "Loop", "Work"][i % 3],
        variables: { item: i, parts: [i, i + 1, i + 2], note: `round ${i}`, prev: last },
      };
      const text = JSON.stringify(entry);
      last = createHash("sha256").update(text).digest("hex");
      const back = JSON.parse(text) as typeof entry;
      // A state snapshot's worth of JSON per entry (the engine reserializes its instances).
      const state = JSON.parse(JSON.stringify(snapshot)) as typeof snapshot;
      state[i % state.length].visit = i;
      // Append the entry to its log chunk (32 chunks open, 1 per 100 entries is new).
      const chunk = join(dir, `run-${i % 8}`, `log-${Math.floor(i / 100)}.jsonl`);
      let fd = fds.get(chunk);
      if (fd === undefined) {
        mkdirSync(join(dir, `run-${i % 8}`), { recursive: true });
        fd = openSync(chunk, "a");
        fds.set(chunk, fd);
        if (fds.size > 32) {
          const [first, firstFd] = fds.entries().next().value as [string, number];
          fds.delete(first);
          closeSync(firstFd);
        }
      }
      writeSync(fd, `${text}\n`);
      // Every 4th entry: a snapshot/record file written whole (temporary + rename).
      if (i % 4 === 0) {
        const target = join(dir, `run-${i % 8}`, `snap-${i % 64}.json`);
        const tmp = join(dir, `run-${i % 8}`, `.tmp-${i}`);
        writeFileSync(tmp, JSON.stringify({ back, hash: last }, null, 2), { flag: "wx" });
        renameSync(tmp, target);
      }
      // Every 16th: read a file back through the thread pool.
      if (i % 16 === 0) {
        JSON.parse(await readFile(join(dir, `run-${i % 8}`, `snap-${i % 64}.json`), "utf8"));
      }
      // Promise churn: a few awaits per entry.
      for (let k = 0; k < 4; k++) await Promise.resolve(k);
    }
  } finally {
    for (const fd of fds.values()) closeSync(fd);
    rmSync(dir, { recursive: true, force: true });
  }
  return performance.now() - begin;
}

/** The runner's speed now: the fastest of `repeats` passes (ms), and every pass. */
export async function calibrate(repeats = 3): Promise<{ calibrationMs: number; passes: number[] }> {
  const passes: number[] = [];
  for (let i = 0; i < repeats; i++) passes.push(await calibrateOnce());
  return { calibrationMs: Math.min(...passes), passes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const n = Number(process.argv[2] ?? 10);
  const all: number[] = [];
  await calibrateOnce(500); // warm-up
  for (let i = 0; i < n; i++) all.push(Math.round(await calibrateOnce()));
  const s = [...all].sort((a, b) => a - b);
  console.log(JSON.stringify({ all, min: s[0], median: s[Math.floor(s.length / 2)], max: s.at(-1) }));
}
