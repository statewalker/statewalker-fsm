// The outputs baseline's shape: keys, digests and comparison (statewalker/statewalker-fsm#99).
import { describe, expect, it } from "vitest";
import { outputsBaseline, readOutputDigests, unchangedOutputs } from "../../src/core/outputs.ts";

const files = (map: Record<string, string>) => async (path: string) => map[path];
const specs = {
  files: [{ path: "a.md" }, { path: "b.md" }, { path: "c.md", required: false }],
  variables: [{ name: "n" }, { name: "skipped", required: false }],
};

describe("outputs baseline", () => {
  it("digests each required declared output; absent ones are null", async () => {
    const digests = await readOutputDigests(specs, files({ "a.md": "x", "c.md": "y" }), { n: 1 });
    expect(Object.keys(digests)).toEqual(["file:a.md", "file:b.md", "variable:n"]);
    expect(digests["file:a.md"]).toMatch(/^[0-9a-f]{64}$/);
    expect(digests["file:b.md"]).toBeNull();
    expect(digests["variable:n"]).toMatch(/^[0-9a-f]{64}$/);
  });

  it("names the outputs that did not change", async () => {
    const before = await readOutputDigests(specs, files({ "a.md": "x" }), { n: 1 });
    const after = await readOutputDigests(specs, files({ "a.md": "x", "b.md": "new" }), { n: 2 });
    expect(unchangedOutputs(before, after)).toEqual(["a.md"]);
  });

  it("is a copy, and absent for a visit with nothing to check", () => {
    const entry = { "file:a.md": null };
    const baseline = outputsBaseline("Draft", 1, entry);
    expect(baseline).toEqual({ state: "Draft", visit: 1, entry: { "file:a.md": null } });
    expect(baseline?.entry).not.toBe(entry);
    expect(outputsBaseline("Draft", 1, {})).toBeUndefined();
    expect(outputsBaseline("Draft", 1, undefined)).toBeUndefined();
  });
});

describe("outputs baseline, a pattern entry (statewalker-fsm#428)", () => {
  const patterned = { files: [{ path: "issues/*.md" }] };
  const listing = (map: Record<string, string>) => async (pattern: string) =>
    Object.keys(map)
      .filter((p) => p.startsWith(pattern.replace("*.md", "")) && p.endsWith(".md"))
      .sort();

  it("is keyed file:<pattern>, null when no file matches", async () => {
    const map = {};
    const digests = await readOutputDigests(patterned, files(map), {}, listing(map));
    expect(digests).toEqual({ "file:issues/*.md": null });
  });

  it("is one digest over the matching paths and their texts: a new file or a change moves it", async () => {
    const one = { "issues/1-a.md": "A" };
    const two = { "issues/1-a.md": "A", "issues/2-b.md": "B" };
    const edited = { "issues/1-a.md": "A2" };
    const d1 = await readOutputDigests(patterned, files(one), {}, listing(one));
    const d2 = await readOutputDigests(patterned, files(two), {}, listing(two));
    const d3 = await readOutputDigests(patterned, files(edited), {}, listing(edited));
    const again = await readOutputDigests(patterned, files({ ...one }), {}, listing(one));
    expect(d1["file:issues/*.md"]).toMatch(/^[0-9a-f]{64}$/);
    expect(new Set([d1, d2, d3].map((d) => d["file:issues/*.md"])).size).toBe(3);
    expect(again).toEqual(d1);
    expect(unchangedOutputs(d1, d2)).toEqual([]);
    expect(unchangedOutputs(d1, again)).toEqual(["issues/*.md"]);
  });

  it("needs a listing to read a pattern entry", async () => {
    await expect(readOutputDigests(patterned, files({}), {})).rejects.toThrow(/list/);
  });
});
