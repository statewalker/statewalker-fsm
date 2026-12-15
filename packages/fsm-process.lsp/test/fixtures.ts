import { fileURLToPath } from "node:url";
import type { LibraryFiles } from "@statewalker/fsm-process.core";
import { readLibrary } from "@statewalker/fsm-process.core/node";

/** The engine's example process library. */
export const EXAMPLES = fileURLToPath(
  new URL("../../fsm-process.core/examples/processes", import.meta.url),
);

/** The example library, with `edit` applied to it. */
export async function examples(edit: (files: LibraryFiles) => void = () => {}) {
  const files = await readLibrary(EXAMPLES);
  edit(files);
  return files;
}

/** The offset of the `n`th (0-based) occurrence of `needle` in `text`. */
export function offsetOf(text: string, needle: string, n = 0): number {
  let at = -1;
  for (let i = 0; i <= n; i++) {
    at = text.indexOf(needle, at + 1);
    if (at < 0) throw new Error(`${needle} not found`);
  }
  return at;
}
