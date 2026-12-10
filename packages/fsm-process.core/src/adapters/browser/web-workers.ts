// The browser loader that stops process code exceeding its wall-time step budget
// (statewalker-fsm#115): each call runs in a dedicated Web Worker (core/isolated-loader.ts), and a
// call over its budget terminates its worker. A browser gives no page code the CPU time of a
// thread, so a CPU budget is refused (`StepBudgetUnsupportedError`), never ignored. Chromium stops
// a worker that never yields about two seconds after `terminate()`; the call itself rejects at
// once. Works in a page and in a worker (nested workers).
import {
  type IsolatedLoader,
  type IsolatedLoaderOptions,
  type IsolateRuntime,
  isolatedLoader,
  isolateWorkerSource,
} from "../../core/index.ts";

/** The worker script: a module worker, modules imported from `blob:` URLs. */
const SOURCE = isolateWorkerSource(
  [
    "const post = (m) => self.postMessage(m);",
    'const listen = (f) => self.addEventListener("message", (e) => f(e.data));',
    'const urlOf = (code) => URL.createObjectURL(new Blob([code], { type: "text/javascript" }));',
  ].join("\n"),
);

let sourceUrl: string | undefined;

/** Dedicated Web Workers: wall time only. */
export const webWorkerRuntime: IsolateRuntime = {
  name: "the browser",
  spawn() {
    sourceUrl ??= URL.createObjectURL(new Blob([SOURCE], { type: "text/javascript" }));
    const worker = new Worker(sourceUrl, { type: "module" });
    return {
      post: (message) => worker.postMessage(message),
      onMessage: (handler) => worker.addEventListener("message", (e) => handler(e.data)),
      onError: (handler) =>
        worker.addEventListener("error", (e) => handler(new Error(e.message || "worker error"))),
      terminate: () => worker.terminate(),
    };
  },
};

/**
 * A process loader whose code runs in Web Workers, each call within the wall-time budget
 * (`options.budget.wallMs`, DEFAULT_STEP_BUDGET's by default). A `cpuMs` throws.
 */
export function webWorkerLoader(options: IsolatedLoaderOptions): IsolatedLoader {
  return isolatedLoader(webWorkerRuntime, options);
}
