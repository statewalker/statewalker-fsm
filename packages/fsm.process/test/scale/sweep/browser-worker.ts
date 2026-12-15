// The browser sweep's Worker (statewalker-root#773): runs one point of the harness's scenario
// (src/conformance/scale-harness.ts) on OPFS, as a browser host runs the engine (in a dedicated
// Worker, where OPFS's sync access handles exist). The messages: browser-protocol.ts.
import { opfsRunStore } from "../../../src/adapters/browser/index.ts";
import { type PointResult, runShape } from "../../../src/conformance/index.ts";
import type { BundleInput } from "../../../src/definitions/index.ts";
import { freshDir } from "../../browser/opfs-util.ts";
import type { FromWorker, Mark, ToWorker } from "./browser-protocol.ts";

const post = (message: FromWorker) => self.postMessage(message);

let ids = 0;
const bundles = new Map<number, { resolve(code: string): void; reject(error: Error): void }>();
/** The build's bundler: the page's (the Node sweep's esbuild). */
const bundler = (input: BundleInput) =>
  new Promise<string>((resolve, reject) => {
    const id = ++ids;
    bundles.set(id, { resolve, reject });
    post({ bundle: { id, input } });
  });

let acked: ((mark: Mark) => void) | undefined;
/** A mark, once the page answered it: the driver read the thread's CPU time there. */
const mark = (name: Mark) =>
  new Promise<void>((resolve) => {
    acked = () => resolve();
    post({ mark: name });
  });

async function point(shape: Parameters<typeof runShape>[1], dir: string): Promise<PointResult> {
  const stores: Array<{ close(): Promise<void> }> = [];
  try {
    await mark("begin");
    const measures = await runShape(
      {
        bundler,
        runStore: async () => {
          const store = await opfsRunStore({ root: await freshDir(`${dir}/${stores.length}`) });
          stores.push(store);
          return store;
        },
      },
      shape,
    );
    await mark("end");
    return { measures };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { failure: { kind: "error", message: message.slice(0, 300) } };
  } finally {
    for (const store of stores) await store.close().catch(() => {});
  }
}

self.onmessage = async (event: MessageEvent<ToWorker>) => {
  const message = event.data;
  if ("bundled" in message) {
    const { id, code, error } = message.bundled;
    const waiting = bundles.get(id);
    bundles.delete(id);
    if (code !== undefined) waiting?.resolve(code);
    else waiting?.reject(new Error(error ?? "no bundle"));
  } else if ("marked" in message) {
    acked?.(message.marked);
  } else if ("point" in message) {
    post({ result: await point(message.point.shape, message.point.dir) });
  }
};

post({ ready: true });
