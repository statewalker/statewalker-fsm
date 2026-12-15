// Migration steps in a process folder (statewalker-root#663): rule M1, the manifest's steps and
// the module's `migrations` export.
import { describe, expect, it } from "vitest";
import { oneLeafProcess } from "../../src/conformance/util.ts";
import {
  type BundledMigrationStep,
  buildLibrary,
  generateEntry,
  stepsBetween,
} from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const bundler = nodeBundler();
const json = (value: unknown) => `${JSON.stringify(value)}\n`;

/** Process `P` (one leaf, `Work`) at `version`, with migration files (by name in migrations/). */
function library(version: number, migrations: Record<string, string>) {
  const files = oneLeafProcess("P");
  files["P/process.json"] = json({ name: "P", version, description: "The P process." });
  for (const [name, text] of Object.entries(migrations)) files[`P/migrations/${name}`] = text;
  return files;
}

async function m1(version: number, migrations: Record<string, string>) {
  const result = await buildLibrary(library(version, migrations), { bundler });
  return result.issues.filter((i) => i.rule === "M1").map((i) => i.message);
}

type Module = { migrations: Record<string, (input: unknown) => unknown> };

async function importModule(code: string): Promise<Module> {
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

describe("migration steps", () => {
  it("go into the manifest, and their migrate functions into the module's migrations", async () => {
    const result = await buildLibrary(
      library(3, {
        "1-2.json": json({ from: 1, to: 2, states: { Old: "Work" } }),
        "1-2.ts": `export const migrate = (input: any) => ({ variables: { ...input.variables, a: 1 } });\n`,
        "2-3.json": json({ from: 2, to: 3 }),
      }),
      { bundler },
    );
    expect(result.issues).toEqual([]);
    const [bundle] = result.bundles;
    expect(bundle?.manifest.migrations).toEqual([
      { from: 1, to: 2, states: { Old: "Work" }, code: true },
      { from: 2, to: 3 },
    ]);
    const module = await importModule(bundle?.module as string);
    expect(Object.keys(module.migrations)).toEqual(["1-2"]);
    expect(module.migrations["1-2"]({ variables: { b: 2 } })).toEqual({
      variables: { b: 2, a: 1 },
    });
  });

  it("leave a process without steps as it was: no manifest field, no module export", async () => {
    const result = await buildLibrary(library(1, {}), { bundler });
    const [bundle] = result.bundles;
    expect(bundle?.manifest).not.toHaveProperty("migrations");
    expect(generateEntry({ "triggers/work.ts": "" })).not.toContain("migrations");
  });

  it("are checked by rule M1", async () => {
    expect(await m1(2, { "1-2.json": json({ from: 1, to: 2 }) })).toEqual([]);
    expect(await m1(3, { "1-2.json": json({ from: 1, to: 2 }) })).toEqual([
      "the last step goes to 2, not to the process's version 3",
    ]);
    expect(
      await m1(4, { "1-2.json": json({ from: 1, to: 2 }), "3-4.json": json({ from: 3, to: 4 }) }),
    ).toEqual(["the steps make one chain: 1-2 is followed by 3-4"]);
    expect(await m1(2, { "1-2.json": json({ from: 1, to: 3 }) })).toEqual([
      "from and to must be 1 and 2, as named",
    ]);
    expect(await m1(2, { "2-1.json": json({ from: 2, to: 1 }) })).toEqual([
      "a step goes forward: 2 is not before 1",
    ]);
    expect(await m1(2, { "one.json": json({ from: 1, to: 2 }) })).toEqual([
      "a migration step is migrations/<from>-<to>.json (or .ts)",
    ]);
    expect(await m1(2, { "1-2.json": json({ from: 1, to: 2, states: { A: "Nowhere" } }) })).toEqual(
      ['renames a state to "Nowhere", which the chart does not have'],
    );
    // A target a later step renames again is fine.
    expect(
      await m1(3, {
        "1-2.json": json({ from: 1, to: 2, states: { A: "B" } }),
        "2-3.json": json({ from: 2, to: 3, states: { B: "Work" } }),
      }),
    ).toEqual([]);
    expect(await m1(2, { "1-2.json": json({ from: 1, to: 2, extra: true }) })).toEqual([
      'unknown field "extra"',
    ]);
    expect(await m1(2, { "1-2.ts": "export const migrate = () => ({});\n" })).toEqual([
      "the step's data, migrations/1-2.json, is missing",
    ]);
    expect(
      await m1(2, {
        "1-2.json": json({ from: 1, to: 2 }),
        "1-2.ts": "export const migrate = () => ({});\nexport const other = 1;\n",
      }),
    ).toEqual(["a step's code exports `migrate`, and only it"]);
  });

  it("are chosen from a run's version to the new one, in order", () => {
    const steps: BundledMigrationStep[] = [
      { from: 1, to: 2 },
      { from: 2, to: 4 },
      { from: 4, to: 5 },
    ];
    expect(stepsBetween(steps, 1, 5)?.map((s) => s.to)).toEqual([2, 4, 5]);
    expect(stepsBetween(steps, 2, 4)?.map((s) => s.to)).toEqual([4]);
    expect(stepsBetween(steps, 3, 5)).toBeUndefined();
    expect(stepsBetween(steps, 5, 5)).toEqual([]);
  });
});
