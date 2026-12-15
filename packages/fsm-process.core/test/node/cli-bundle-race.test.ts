// `pnpm cli` bundles the CLI into one file before each call (scripts/cli.mjs): calls made at once
// bundle into the same file, and one must never run a file another is still writing
// (statewalker/statewalker-fsm#303).
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error: a plain JavaScript script, typed by its JSDoc
import { bundleCli } from "../../scripts/cli.mjs";

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-cli-race-"));
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

/** Whether `text` is a whole bundle: esbuild ends it with its inline source map. */
const whole = (text: string) => /\/\/# sourceMappingURL=data:[^\n]+\n?$/.test(text);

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
    await Promise.all([1, 2].map(() => bundleCli(outfile)));
    done = true;
    await reader;
    expect(seen).toEqual([]);
    expect(whole(await readFile(outfile, "utf8"))).toBe(true);
  });
});
