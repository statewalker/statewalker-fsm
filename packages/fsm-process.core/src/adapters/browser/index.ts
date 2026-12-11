// Browser adapters: the OPFS run store, the Web Locks run lock and the Web Worker loader. They use web APIs only when
// called, so importing them on another runtime is harmless.
// See modules.json for what it may import.
export * from "./opfs.ts";
export * from "./web-locks.ts";
export * from "./web-workers.ts";
