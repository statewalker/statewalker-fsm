import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { validateLibrary } from "../src/definitions/index.ts";
import { readLibrary } from "../src/node/index.ts";
import { validLibrary } from "./definitions/fixtures.ts";

let dir: string | undefined;
afterEach(async () => {
  if (dir) await rm(dir, { recursive: true, force: true });
});

it("readLibrary reads a library folder into the files the build takes", async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-process-"));
  const files = validLibrary();
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, path)), { recursive: true });
    await writeFile(join(dir, path), text);
  }
  await mkdir(join(dir, "Review/node_modules/x"), { recursive: true });
  await writeFile(join(dir, "Review/node_modules/x/index.js"), "skipped");
  const read = await readLibrary(dir);
  expect(read).toEqual(files);
  expect(validateLibrary(read).valid).toBe(true);
});

it("readLibrary skips dot folders, such as a run home inside the library (#302)", async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-process-"));
  const files = validLibrary();
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, path)), { recursive: true });
    await writeFile(join(dir, path), text);
  }
  await mkdir(join(dir, ".home/runs"), { recursive: true });
  await writeFile(join(dir, ".home/runs/run.json"), "{}");
  await mkdir(join(dir, "Review/.scratch"), { recursive: true });
  await writeFile(join(dir, "Review/.scratch/notes.md"), "skipped");
  const read = await readLibrary(dir);
  expect(read).toEqual(files);
  expect(validateLibrary(read).issues.filter((i) => i.severity === "error")).toEqual([]);
});
