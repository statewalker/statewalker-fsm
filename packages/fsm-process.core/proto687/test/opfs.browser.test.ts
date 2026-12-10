// Re-arming in the browser on OPFS: the engine is dropped (unloaded page), a file is written
// straight into OPFS (another tab, a tool), a new engine re-arms from data and the trigger fires.
// Live outside writes: a FileSystemObserver where the browser has one, else a reconcile on load.
import { expect, it } from "vitest";
import { fileKey, localEvaluator, TriggerEngine } from "../engine.ts";
import { opfsKv } from "../browser/opfs-kv.ts";
import { triggers } from "../sample.ts";

async function fresh(name: string) {
  const root = await navigator.storage.getDirectory();
  await root.removeEntry(name, { recursive: true }).catch(() => {});
  return root.getDirectoryHandle(name, { create: true });
}
const engineOn = (dir: FileSystemDirectoryHandle, events: string[]) =>
  new TriggerEngine({
    kv: opfsKv(dir),
    evaluator: localEvaluator(triggers),
    now: () => Date.now(),
    onEvent: (e) => events.push(e.proposal.event),
  });

it("unloaded, a file written into OPFS, reloaded: the subscription fires", async () => {
  const dir = await fresh("p687-a");
  const events: string[] = [];
  await engineOn(dir, events).arm("1:Collect", 1, ["Inbox", "Ready.D"]);
  // Outside writer, engine gone.
  const inbox = await (await dir.getDirectoryHandle("files", { create: true })).getDirectoryHandle("inbox", { create: true });
  const w = await (await inbox.getFileHandle("drop.txt", { create: true })).createWritable();
  await w.write("x");
  await w.close();
  const reloaded = engineOn(dir, events);
  await reloaded.load();
  expect(events).toEqual(["fileArrived"]);
});

it("live: a FileSystemObserver (if present) reports an outside write", async () => {
  const FSO = (globalThis as { FileSystemObserver?: new (cb: (records: unknown[]) => void) => { observe(h: FileSystemHandle, o?: { recursive?: boolean }): Promise<void>; disconnect(): void } }).FileSystemObserver;
  console.log(`FileSystemObserver: ${typeof FSO}`);
  if (!FSO) return;
  const dir = await fresh("p687-b");
  const files = await dir.getDirectoryHandle("files", { create: true });
  const events: string[] = [];
  const engine = engineOn(dir, events);
  await engine.arm("1:Wait", 1, ["Ready.D"]);
  let delivered = 0;
  const observer = new FSO((records) => {
    delivered += records.length;
    console.log(engine.watched(), JSON.stringify(records.map((r) => ({ type: (r as { type: string }).type, path: (r as { relativePathComponents: string[] }).relativePathComponents }))));
    for (const r of records as { relativePathComponents: string[] }[]) {
      engine.notify([fileKey(r.relativePathComponents.join("/"))]).catch((e) => console.log(`notify failed: ${e}`));
    }
  });
  await observer.observe(files, { recursive: true });
  // The outside writer: another context (a dedicated Worker), as another tab or tool would be.
  const code = `onmessage = async () => { const r = await navigator.storage.getDirectory();
    const f = await (await r.getDirectoryHandle("p687-b")).getDirectoryHandle("files");
    const h = await (await f.getFileHandle("ready.txt", { create: true })).createSyncAccessHandle();
    h.write(new TextEncoder().encode("go")); h.flush(); h.close(); postMessage("ok"); };`;
  const worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
  await new Promise((r) => {
    worker.onmessage = r;
    worker.postMessage(0);
  });
  worker.terminate();
  const end = Date.now() + 5000;
  while (!events.length && Date.now() < end) await new Promise((r) => setTimeout(r, 50));
  observer.disconnect();
  console.log(`observer records: ${delivered}; events: ${events.join(",") || "nothing"}`);
  expect(events).toEqual(["ready"]);
});
