// serveViews / connectViews: the views requests between the page and the engine's Worker.
import { describe, expect, it } from "vitest";
import {
  connectDebugger,
  connectExplorer,
  connectViews,
  fileTransfersClient,
  serveDebugger,
  serveExplorer,
  serveViews,
} from "../../src/adapters/wire/index.ts";
import type { DebuggerViews } from "../../src/debug/index.ts";
import type { Explorer } from "../../src/explorer/index.ts";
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

describe("serveViews with files", () => {
  it("serves the run's file transfers on the views port once its views listen", async () => {
    const { port1: worker, port2: page } = new MessageChannel();
    const opened: string[] = [];
    const files = {
      async openFile(run: string, uri: string) {
        opened.push(`${run} ${uri}`);
        const content = new TextEncoder().encode("hi");
        return {
          reference: { uri, name: "a.txt", size: 2, type: "text/plain", hash: "" },
          content: (async function* () {
            yield content;
          })(),
        };
      },
      async uploadFile() {
        throw new Error("not here");
      },
    };
    const views = {
      async connect() {
        await tick();
        return () => {};
      },
      addressOf: () => undefined,
    } as unknown as StateViews;
    serveViews(worker, views, me, { files: files as never });
    worker.start();
    const port = connectViews(page, "r1");
    const client = fileTransfersClient(port);
    const { content } = await client.openFile("run:root/data/a.txt");
    let text = "";
    for await (const chunk of content) text += new TextDecoder().decode(chunk);
    expect(text).toBe("hi");
    expect(opened).toEqual(["r1 run:root/data/a.txt"]);
    client.close();
    worker.close();
  });
});

describe("serveExplorer and connectExplorer", () => {
  it("connects each explorer port the page sends, as the host's actor; stop ends them", async () => {
    const { port1: worker, port2: page } = new MessageChannel();
    const connected: unknown[] = [];
    let stopped = 0;
    const explorer = {
      connect(actor: unknown, port: MessagePort) {
        connected.push({ actor, port: port instanceof MessagePort });
        return () => stopped++;
      },
    } as unknown as Explorer;
    const stop = serveExplorer(worker, explorer, me);
    worker.start();
    connectExplorer(page);
    page.postMessage({ "fsm-process": "views", run: "r1" });
    await tick();
    expect(connected).toEqual([{ actor: me, port: true }]);
    stop();
    expect(stopped).toBe(1);
    connectExplorer(page);
    await tick();
    expect(connected).toHaveLength(1);
    worker.close();
  });
});

describe("serveDebugger and connectDebugger", () => {
  it("connects each debugger port the page sends to its target, as the host's actor; stop ends them", async () => {
    const { port1: worker, port2: page } = new MessageChannel();
    const connected: unknown[] = [];
    let stopped = 0;
    const views = {
      async connect(target: unknown, actor: unknown, port: MessagePort) {
        connected.push({ target, actor, port: port instanceof MessagePort });
        return () => stopped++;
      },
    } as unknown as DebuggerViews;
    const stop = serveDebugger(worker, views, me);
    worker.start();
    const first = connectDebugger(page, { run: "r1", session: "s1" });
    connectDebugger(page, { process: "Steps" });
    page.postMessage({ "fsm-process": "debugger" });
    page.postMessage({ "fsm-process": "explorer" });
    await tick();
    expect(connected).toEqual([
      { target: { run: "r1", session: "s1" }, actor: me, port: true },
      { target: { process: "Steps" }, actor: me, port: true },
    ]);
    // a connection the page closes stops at once, once
    expect(first.port).toBeInstanceOf(MessagePort);
    first.close();
    first.close();
    await tick();
    expect(stopped).toBe(1);
    stop();
    await tick();
    expect(stopped).toBe(2);
    page.close();
    worker.close();
  });
});
