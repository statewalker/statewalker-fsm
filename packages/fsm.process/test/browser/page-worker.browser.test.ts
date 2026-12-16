// The browser setup end to end: the engine runs in a page Worker on OPFS, and the page answers an
// input request through views connected over a MessageChannel.

import { ClientStub } from "@statewalker/webrun-views";
import { afterAll, beforeAll, expect, inject, it } from "vitest";
import { connectViews, webLocksRunLock } from "../../src/index.ts";

function next<T>(worker: Worker, pick: (data: Record<string, unknown>) => T | undefined) {
  return new Promise<T>((resolve, reject) => {
    worker.addEventListener("error", (e) => reject(new Error(e.message)));
    worker.addEventListener("message", function on(m) {
      const found = pick(m.data);
      if (found === undefined) return;
      worker.removeEventListener("message", on);
      resolve(found);
    });
  });
}

async function surface(client: ClientStub, key: string) {
  for (let i = 0; i < 2_000; i++) {
    const id = client
      .surfaceIds()
      .find((s) => s.endsWith(`/${key}`) && client.version(s) !== undefined);
    if (id) return id;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error(`no surface ${key}: ${JSON.stringify(client.surfaceIds())}`);
}

// The Worker starts before the test, from its script and given the library, both built once for
// the run (global-setup.ts): the test times the engine in the Worker and the page answering it,
// not the Worker's start; the setup neither bundles nor loads the engine's modules one by one (#445).
let worker: Worker;
beforeAll(async () => {
  const script = new Blob([inject("workerScripts").engine], { type: "text/javascript" });
  worker = new Worker(URL.createObjectURL(script), { type: "module" });
  const ready = next(worker, (d) => d.ready as boolean | undefined);
  worker.postMessage({ library: inject("expenseBundles") });
  await ready;
});
afterAll(() => worker.terminate());

it("the engine in a page Worker runs a process whose requests the page answers over a MessageChannel", async () => {
  const started = next(worker, (d) => d.run as string | undefined);
  const locked = next(worker, (d) => d.locked as boolean | undefined);
  const ended = next(worker, (d) => d.ended as { run: string; status: string } | undefined);
  worker.postMessage({ start: true, dir: "page-worker" });
  const run = await started;
  expect(await locked, "the run's Web Lock is held while the Worker advances it").toBe(true);
  const lock = webLocksRunLock();
  expect(await lock.acquire(run), "the page cannot take the run").toBeUndefined();

  const client = new ClientStub("page").connect(connectViews(worker, run));
  const details = await surface(client, "details");
  const first = await client.write(details, "/answer", {
    action: "accept",
    value: { title: "Taxi", amount: 12 },
  });
  expect(first.accepted).toBe(true);
  const ok = await surface(client, "ok");
  const second = await client.write(ok, "/answer", {
    action: "accept",
    value: { decision: "approve" },
  });
  expect(second.accepted).toBe(true);

  expect(await ended).toEqual({ run, status: "completed" });
  const free = await lock.acquire(run);
  expect(free?.held, "the lock is released when the run ends").toBe(true);
  await free?.release();
  client.close();
});
