// The browser's seed page, for the scale tests only (statewalker-root#774): served beside the app
// (same origin, so the same OPFS the app's engine Worker opens), it writes the batches the test
// hands it (store-transfer.ts) into the browser engine host's run store, before the app loads.
import { opfsRunStore } from "@statewalker/fsm-process.core";
import { writeBatch } from "./store-transfer.ts";

const store = opfsRunStore();

/** Writes one batch; resolves how many files. Called by the test through `page.evaluate`. */
(globalThis as { seedBatch?: (batch: string) => Promise<number> }).seedBatch = async (batch) =>
  writeBatch((await store).files, batch);
