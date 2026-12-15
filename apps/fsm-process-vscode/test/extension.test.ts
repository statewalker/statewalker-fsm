// The extension's two parts that run without VS Code: which command starts the adapter, and that
// the debug configurations it contributes name the arguments the adapter reads.
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { AdapterNotFound, adapterCommand, INSTALLED_ADAPTER } from "../src/adapter-command.ts";

describe("the adapter command", () => {
  it("runs the workspace's installed adapter with node", () => {
    const found = adapterCommand({}, "/w", (p) => p === `/w/${INSTALLED_ADAPTER}`);
    expect(found).toEqual({ command: "node", args: [`/w/${INSTALLED_ADAPTER}`], cwd: "/w" });
  });

  it("prefers the configured script and node, relative to the workspace folder", () => {
    const found = adapterCommand(
      { adapter: "tools/dap.js", node: "/opt/node24/bin/node" },
      "/w/",
      () => true,
    );
    expect(found).toEqual({
      command: "/opt/node24/bin/node",
      args: ["/w/tools/dap.js"],
      cwd: "/w/",
    });
  });

  it("says what to install when there is no adapter", () => {
    expect(() => adapterCommand({}, "/w", () => false)).toThrow(AdapterNotFound);
    expect(() => adapterCommand({}, undefined, () => true)).toThrow(/install/);
    expect(() => adapterCommand({ adapter: "C:\\dap.js" }, "/w", () => false)).toThrow(
      /C:\\dap\.js does not exist/,
    );
  });
});

describe("the contributed debug configurations", () => {
  it("are the adapter's launch and attach arguments", async () => {
    const manifest = JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8"),
    );
    const [debuggerEntry] = manifest.contributes.debuggers;
    expect(debuggerEntry.type).toBe("fsm-process");
    const { launch, attach } = debuggerEntry.configurationAttributes;
    expect(Object.keys(launch.properties).sort()).toEqual([
      "home",
      "library",
      "parameters",
      "process",
      "runId",
      "stopOnEntry",
    ]);
    expect(Object.keys(attach.properties).sort()).toEqual(["engine", "home", "run"]);
    // The adapter's README documents the same names.
    const readme = await readFile(
      new URL("../../../packages/fsm.process-dap/README.md", import.meta.url),
      "utf8",
    );
    for (const name of [...Object.keys(launch.properties), ...Object.keys(attach.properties)])
      expect(readme).toContain(`"${name}"`);
  });
});
