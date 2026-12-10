// Re-arming on Node with a real process: kill the host (SIGKILL), change data while it is down,
// restart: the trigger fires. And live: fs.watch reports a file dropped by another tool.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readdirSync } from "node:fs";
import { createInterface } from "node:readline";
import { afterEach, expect, it } from "vitest";

const host = fileURLToPath(new URL("../node/host.ts", import.meta.url));
const pkg = fileURLToPath(new URL("../..", import.meta.url));
// tsx's loader in this process's node (no wrapper process: SIGKILL must kill the host itself).
const pnpm = fileURLToPath(new URL("../../../../node_modules/.pnpm/", import.meta.url));
const tsxDir = readdirSync(pnpm).find((d) => d.startsWith("tsx@"));
const tsxLoader = pathToFileURL(join(pnpm, `${tsxDir}/node_modules/tsx/dist/loader.mjs`)).href;
const running: ChildProcess[] = [];
afterEach(() => {
  for (const p of running) p.kill("SIGKILL");
  running.length = 0;
});

function start(dir: string, mode?: string) {
  const child = spawn(process.execPath, ["--import", tsxLoader, host, dir, ...(mode ? [mode] : [])], {
    cwd: pkg,
    stdio: ["pipe", "pipe", "inherit"],
  });
  running.push(child);
  const lines: Record<string, unknown>[] = [];
  const waiters: (() => void)[] = [];
  createInterface({ input: child.stdout! }).on("line", (l) => {
    lines.push(JSON.parse(l));
    for (const w of waiters.splice(0)) w();
  });
  const until = async (pred: (l: Record<string, unknown>) => boolean, ms = 8000) => {
    const end = Date.now() + ms;
    while (!lines.some(pred)) {
      if (Date.now() > end) throw new Error(`timeout; lines: ${JSON.stringify(lines)}`);
      await new Promise<void>((r) => {
        waiters.push(r);
        setTimeout(r, 100);
      });
    }
    return lines.find(pred)!;
  };
  const kill = () =>
    new Promise<void>((r) => {
      child.once("exit", () => r());
      child.kill("SIGKILL");
    });
  return { child, lines, until, kill };
}
const eventOf = (l: Record<string, unknown>) =>
  (l.event as { proposal: { event: string; facts?: unknown } } | undefined)?.proposal;

it("killed host, a file dropped while down, restart: the subscription fires", async () => {
  const dir = await mkdtemp(join(tmpdir(), "p687-"));
  const a = start(dir, "arm");
  const ready = await a.until((l) => !!l.ready);
  expect(ready.armed).toBe(3);
  await a.kill();
  await writeFile(join(dir, "files", "inbox", "dropped.txt"), "hello"); // another tool, host down
  const b = start(dir);
  const ev = eventOf(await b.until((l) => !!eventOf(l)));
  expect(ev).toEqual({ event: "fileArrived", facts: { name: "dropped.txt", path: "/inbox/dropped.txt" } });
  expect(b.child.pid).not.toBe(a.child.pid);
}, 30_000);

it("killed host past its timer: the restart fires the timer from data", async () => {
  const dir = await mkdtemp(join(tmpdir(), "p687-"));
  const a = start(dir, "arm");
  await a.until((l) => !!l.ready);
  await a.kill();
  await new Promise((r) => setTimeout(r, 5200));
  const b = start(dir);
  expect(eventOf(await b.until((l) => !!eventOf(l)))).toEqual({ event: "done" });
}, 30_000);

it("live: fs.watch reports a file another tool drops (observation of file:/ready.txt)", async () => {
  const dir = await mkdtemp(join(tmpdir(), "p687-"));
  const a = start(dir, "arm");
  await a.until((l) => !!l.ready);
  await writeFile(join(dir, "files", "ready.txt"), "go");
  expect(eventOf(await a.until((l) => !!eventOf(l)))).toEqual({ event: "ready" });
}, 30_000);

it("live: a write through the engine's API needs no watcher", async () => {
  const dir = await mkdtemp(join(tmpdir(), "p687-"));
  const a = start(dir, "arm");
  await a.until((l) => !!l.ready);
  a.child.stdin!.write(`${JSON.stringify({ write: [{ key: "file:/inbox/api.txt", value: "x" }] })}\n`);
  expect(eventOf(await a.until((l) => !!eventOf(l)))).toMatchObject({ event: "fileArrived" });
}, 30_000);
