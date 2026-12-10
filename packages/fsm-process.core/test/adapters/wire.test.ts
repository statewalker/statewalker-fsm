// serveViews / connectViews: the views requests between the page and the engine's Worker.
import { describe, expect, it } from "vitest";
import { connectViews, serveViews } from "../../src/adapters/wire/index.ts";
import type { StateViews } from "../../src/hitl/index.ts";

const me = { kind: "person" as const, id: "me" };
const tick = () => new Promise((r) => setTimeout(r, 10));

/** A views stand-in recording what it was asked to connect. */
function recordingViews() {
  const calls: Array<{ run: string; actor: unknown }> = [];
  let stopped = 0;
  const views = {
    async connect(run: string, actor: unknown) {
      calls.push({ run, actor });
      return () => stopped++;
    },
  } as unknown as StateViews;
  return { views, calls, stopped: () => stopped };
}

describe("serveViews and connectViews", () => {
  it("connects each port the page sends to the run's views, as the host's actor", async () => {
    const { port1: worker, port2: page } = new MessageChannel();
    const { views, calls } = recordingViews();
    serveViews(worker, views, me);
    worker.start();
    connectViews(page, "r1");
    page.postMessage({ hello: "not a views request" });
    await tick();
    expect(calls).toEqual([{ run: "r1", actor: me }]);
    worker.close();
  });

  it("stop ends the listening and the connections it made", async () => {
    const { port1: worker, port2: page } = new MessageChannel();
    const recorded = recordingViews();
    const stop = serveViews(worker, recorded.views, me);
    worker.start();
    connectViews(page, "r1");
    await tick();
    stop();
    await tick();
    expect(recorded.stopped()).toBe(1);
    connectViews(page, "r2");
    await tick();
    expect(recorded.calls.map((c) => c.run)).toEqual(["r1"]);
    worker.close();
  });
});
