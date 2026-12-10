// PROTOTYPE (#687, triggers). A Node host for one run: `tsx host.ts <dir> [arm]`. On start it
// re-arms (load), or arms the sample leaf `1:Collect` (Inbox subscription, Ready observation, a
// 5 s timer). While running, fs.watch on the run's files reports outside writes to the engine.
// Prints one JSON line per event; reads JSON lines on stdin ({ write: [{ key, value }] }).
import { watch } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join, sep } from "node:path";
import { createInterface } from "node:readline";
import { fileKey, localEvaluator, TriggerEngine } from "../engine.ts";
import { triggers } from "../sample.ts";
import { nodeKv } from "./node-kv.ts";

const [dir, mode] = process.argv.slice(2);
const out = (v: unknown) => process.stdout.write(`${JSON.stringify(v)}\n`);
let alarm: NodeJS.Timeout | undefined;
const engine: TriggerEngine = new TriggerEngine({
  kv: nodeKv(dir),
  evaluator: localEvaluator(triggers),
  now: () => Date.now(),
  onEvent: (e) => out({ event: e }),
  setAlarm: (t) => {
    clearTimeout(alarm);
    if (t !== undefined) alarm = setTimeout(() => void engine.tick(), Math.max(0, t - Date.now()));
  },
});

const files = join(dir, "files");
await mkdir(join(files, "inbox"), { recursive: true });
if (mode === "arm") await engine.arm("1:Collect", 1, ["Inbox", "Ready.T", "after:5s"]);
else await engine.load();
// Outside writes: the watcher only turns a path into a key; the engine decides what it affects.
watch(files, { recursive: true }, (_type, name) => {
  if (name) void engine.notify([fileKey(String(name).split(sep).join("/"))]);
});
out({ ready: true, pid: process.pid, armed: engine.size, watched: engine.watched() });
for await (const line of createInterface({ input: process.stdin })) {
  const cmd = JSON.parse(line);
  if (cmd.write) await engine.write(cmd.write);
  out({ done: true, armed: engine.size });
}
