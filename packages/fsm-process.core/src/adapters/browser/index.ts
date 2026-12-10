// Browser adapters: the OPFS run store (and, with the run lock port, the Web Locks run lock).
// They use web APIs only when called, so importing them on another runtime is harmless.
// See modules.json for what it may import.
export * from "./opfs.ts";
