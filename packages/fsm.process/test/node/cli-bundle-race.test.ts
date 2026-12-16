// `pnpm cli` bundles the CLI into one file before each call (scripts/cli.mjs): calls made at once
// bundle into the same file, and one must never run a file another is still writing
// (statewalker/statewalker-fsm#303).
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error: a plain JavaScript script, typed by its JSDoc
import { bundleCli } from "../../scripts/cli.mjs";

let dir: string;
let entry: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-cli-race-"));
  // A large entry that bundles fast: the race is in how the bundle is written, not in what it
  // holds, and bundling the whole CLI took most of the test's time budget (#376). A bundle of a
  // few megabytes takes more than one write, so a reader can catch it half written.
  entry = join(dir, "entry.mjs");
  await writeFile(entry, `export const text = ${JSON.stringify("x".repeat(2 << 20))};\n`);
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

/** Whether `text` is a whole bundle: esbuild ends it with its inline source map. */
const whole = (text: string) => /\/\/# sourceMappingURL=data:[^\n]+\n?$/.test(text);

/**
 * Rounds of three concurrent bundles. Written straight to the file (the bug of #303), each run
 * of 8 rounds showed 50 to 140 partly written reads; the old test, two bundles of the whole CLI,
 * caught it about one run in three.
 */
const ROUNDS = 4;

describe("bundleCli", { timeout: 30_000 }, () => {
  it("never leaves a partly written bundle where a concurrent call runs it", async () => {
    const outfile = join(dir, "cli/bin.mjs");
    let done = false;
    const seen: number[] = [];
    // What a concurrent call would run: the file as it is at any moment of the other bundles.
    const reader = (async () => {
      while (!done) {
        const text = await readFile(outfile, "utf8").catch(() => undefined);
        if (text !== undefined && !whole(text)) seen.push(text.length);
        await new Promise((r) => setImmediate(r));
      }
    })();
    for (let round = 0; round < ROUNDS; round++) {
      await Promise.all([1, 2, 3].map(() => bundleCli(outfile, entry)));
    }
    done = true;
    await reader;
    expect(seen).toEqual([]);
    expect(whole(await readFile(outfile, "utf8"))).toBe(true);
  });
});
