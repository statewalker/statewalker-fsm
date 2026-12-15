// Every example process runs to its end on Node with its scripted answers, through the portable
// runner the browser and workerd tests use too; the library holds exactly the catalog's examples,
// each with its README and answers (and the agent ones with their fake agent's script).
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { EXAMPLES, exampleFile, portableExamples } from "../../examples/catalog.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { validateLibrary } from "../../src/definitions/index.ts";
import { decodeAnswerScript } from "../../src/hitl/index.ts";
import { nodeBundler, readLibrary } from "../../src/node/index.ts";
import { runExample } from "./run-example.ts";

const dir = fileURLToPath(new URL("../../examples/processes", import.meta.url));
const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };

describe("the example library", () => {
  it("holds the catalog's examples and their children, each example with its README and answers", async () => {
    const folders = (await readdir(dir, { withFileTypes: true }))
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
    expect(folders).toEqual(EXAMPLES.flatMap((e) => [e.name, ...(e.children ?? [])]).sort());
    const files = await readLibrary(dir);
    for (const example of EXAMPLES) {
      expect(files[exampleFile(example.name, "readme")], `${example.name}'s README`).toMatch(
        /## How to run it/,
      );
      decodeAnswerScript(files[exampleFile(example.name, "answers")]);
      if (example.kind === "agents") {
        expect(files[exampleFile(example.name, "agent")], `${example.name}'s agent`).toBeDefined();
        expect(
          Object.keys(files).some((f) => f.startsWith(`${example.name}/scripted/`)),
          `${example.name} has scripted stand-ins for runtimes without a CLI`,
        ).toBe(true);
      }
    }
  });

  it("gives every agent state Write for its file outputs and no output its trigger assigns (A1, A2)", async () => {
    const issues = validateLibrary(await readLibrary(dir)).issues.filter(
      (i) => i.rule === "A1" || i.rule === "A2",
    );
    expect(issues).toEqual([]);
  });
});

describe("the examples on Node", { timeout: 60_000 }, () => {
  for (const example of portableExamples()) {
    it(`${example.name} (${example.kind}) runs to its end with its scripted answers`, async () => {
      const outcome = await runExample(host, await readLibrary(dir), example);
      expect(outcome.end).toMatchObject(example.ends);
      expect(outcome.unused, "every scripted answer was asked for").toBe(0);
      expect(outcome.variables).toMatchObject(example.variables ?? {});
    });
  }
});

describe("the README index", () => {
  it("lists every example", async () => {
    const index = await readFile(new URL("../../examples/README.md", import.meta.url), "utf8");
    for (const example of EXAMPLES) expect(index).toContain(`[${example.name}]`);
  });
});
