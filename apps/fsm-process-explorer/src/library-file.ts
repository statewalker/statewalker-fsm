// The app's library file: the sample library's bundles, built in Node (scripts/library.ts) and
// published by the engine's Worker at start. Written and read only here.
import type { ProcessBundle } from "@statewalker/fsm-process.core";

/** Its name, beside the page. */
export const LIBRARY_FILE = "library.json";

export function encodeLibrary(bundles: ProcessBundle[]): string {
  return JSON.stringify({ format: 1, bundles });
}

export function decodeLibrary(text: string): ProcessBundle[] {
  const value = JSON.parse(text) as { format?: unknown; bundles?: unknown };
  if (value?.format !== 1 || !Array.isArray(value.bundles)) {
    throw new Error(`${LIBRARY_FILE} is not a library file of format 1`);
  }
  return value.bundles as ProcessBundle[];
}

/** Fetches and reads the library file beside `base` (the page's or the Worker's URL). */
export async function fetchLibrary(base: string): Promise<ProcessBundle[]> {
  const response = await fetch(new URL(LIBRARY_FILE, base));
  if (!response.ok) throw new Error(`${LIBRARY_FILE}: ${response.status} ${response.statusText}`);
  return decodeLibrary(await response.text());
}
