// The Node loader that stops process code exceeding its step budget (statewalker-fsm#115): each
// call runs in a worker thread (core/isolated-loader.ts), whose CPU time the engine reads with
// `worker.cpuUsage()`; a call over its wall or CPU budget terminates its worker.
import { Worker } from "node:worker_threads";
import {
  type IsolatedLoader,
  type IsolatedLoaderOptions,
  type IsolateRuntime,
  type IsolateWorker,
  isolatedLoader,
  isolateWorkerSource,
} from "../core/index.ts";

/** The worker script: messages through `parentPort`, modules imported from `data:` URLs. */
const SOURCE = isolateWorkerSource(
  [
    'const { parentPort } = require("node:worker_threads");',
    "const post = (m) => parentPort.postMessage(m);",
    'const listen = (f) => parentPort.on("message", f);',
    'const urlOf = (code) => "data:text/javascript;charset=utf-8," + encodeURIComponent(code);',
  ].join("\n"),
);

const threads = new WeakMap<IsolateWorker, Worker>();

/** Node's worker threads, measured with `worker.cpuUsage()` (user and system time). */
export const workerThreadRuntime: IsolateRuntime = {
  name: "Node worker threads",
  spawn() {
    const thread = new Worker(SOURCE, { eval: true });
    // An idle worker does not keep the process alive.
    thread.unref();
    const worker: IsolateWorker = {
      post: (message) => thread.postMessage(message),
      onMessage: (handler) => void thread.on("message", handler),
      onError: (handler) => {
        thread.on("error", handler);
        thread.on("exit", (code) => handler(new Error(`the worker thread exited (${code})`)));
      },
      // Node drains the worker's ports before `exit`: every message it sent is delivered first.
      onExit: (handler) => void thread.once("exit", () => handler()),
      terminate: () => thread.terminate(),
    };
    threads.set(worker, thread);
    return worker;
  },
  async cpuMs(worker) {
    const thread = threads.get(worker);
    if (!thread) return 0;
    const { user, system } = await thread.cpuUsage();
    return (user + system) / 1000;
  },
};

/**
 * A process loader whose code runs in worker threads, each call within the step budget
 * (`options.budget`, DEFAULT_STEP_BUDGET's by default): wall and CPU time.
 */
export function workerThreadLoader(options: IsolatedLoaderOptions): IsolatedLoader {
  return isolatedLoader(workerThreadRuntime, options);
}
