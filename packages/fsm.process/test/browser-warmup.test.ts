// The browser tests' Worker modules are compiled as the dev server starts (vitest.browser.config.ts,
// `workerModules`): a Worker module missing from the list would be compiled again in the setup of
// the files that open it, over the setup's time limit on loaded runners (#374, #375).
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { workerModules } from "../vitest.browser.config.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Every module a browser test file or its helpers start a Worker of, relative to the package. */
async function opened(): Promise<string[]> {
  const found = new Set<string>();
  const dir = join(root, "test/browser");
  for (const name of await readdir(dir)) {
    if (!name.endsWith(".ts")) continue;
    const source = await readFile(join(dir, name), "utf8");
    for (const m of source.matchAll(/new Worker\(\s*new URL\(\s*"([^"]+)",\s*import\.meta\.url/g)) {
      found.add(`./${relative(root, resolve(dir, m[1]))}`);
    }
  }
  return [...found].sort();
}

it("warms every Worker module the browser tests open, and nothing else", async () => {
  const modules = await opened();
  expect(modules.length).toBeGreaterThan(0);
  expect([...workerModules].sort()).toEqual(modules);
});
