// The example processes in workerd (Miniflare): the deterministic and sub-process ones run to their
// end with their scripted answers, each in its own Durable Object on its SQLite storage, their
// processes loaded through the Worker Loader. The library is read here, in Node, and sent along.
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { portableExamples } from "../../examples/catalog.ts";
import { readLibrary } from "../../src/node/index.ts";
import { startWorkerd, type Workerd } from "./harness.ts";

const dir = fileURLToPath(new URL("../../examples/processes", import.meta.url));
let workerd: Workerd;
let files: Record<string, string>;
beforeAll(async () => {
  // The library's text files: an example's screenshots and run bundle stay in Node.
  files = Object.fromEntries(
    Object.entries(await readLibrary(dir)).filter(([path]) => !/\.(png|bundle)$/.test(path)),
  );
  workerd = await startWorkerd();
});
afterAll(() => workerd?.dispose());

type Result =
  | { ok: true; result: { end: unknown; unused: number; variables: Record<string, unknown> } }
  | { ok: false; error: string };

describe("the examples in workerd", () => {
  for (const example of portableExamples()) {
    it(`${example.name} (${example.kind}) runs to its end with its scripted answers`, async () => {
      const outcome = await workerd.call<Result>("/scenario", {
        suite: "example",
        test: example.name,
        files,
      });
      if (!outcome.ok) throw new Error(outcome.error);
      expect(outcome.result.end).toMatchObject(example.ends);
      expect(outcome.result.unused).toBe(0);
      expect(outcome.result.variables).toMatchObject(example.variables ?? {});
    });
  }
});
