// Which runtimes the apps' end-to-end tests run on (test/runtimes.ts): `FSM_RUNTIMES`, or every
// runtime there is; `cellb` only where CellB is (statewalker/statewalker-root#777).
import { describe, expect, it } from "vitest";
import { cellbProject } from "./cellb.ts";
import { scaleRuntimeOf, selectRuntimes } from "./runtimes.ts";

describe("the runtimes of the apps' end-to-end tests", () => {
  it("are every runtime by default, cellb only when CellB is there", () => {
    expect(selectRuntimes(undefined, false)).toEqual(["browser", "node", "workerd"]);
    expect(selectRuntimes(undefined, true)).toEqual(["browser", "node", "workerd", "cellb"]);
  });

  it("are the ones FSM_RUNTIMES names, unknown names left out", () => {
    expect(selectRuntimes("workerd, node", false)).toEqual(["workerd", "node"]);
    expect(selectRuntimes("workerd,cellb,nope", true)).toEqual(["workerd", "cellb"]);
  });

  it("refuse cellb named where CellB is not there, saying how to give it", () => {
    expect(() => selectRuntimes("cellb", false)).toThrow(/FSM_CELLB/);
  });
});

describe("the scale sizes of a runtime", () => {
  it("are its own, cellb's workerd's (it runs workerd's host)", () => {
    expect(scaleRuntimeOf("browser")).toBe("browser");
    expect(scaleRuntimeOf("node")).toBe("node");
    expect(scaleRuntimeOf("workerd")).toBe("workerd");
    expect(scaleRuntimeOf("cellb")).toBe("workerd");
  });
});

describe("the apps' host on CellB", () => {
  it("binds what the workerd runtime binds: the engine object on SQLite, the loader, the app", () => {
    const project = cellbProject({ app: "/tmp/app", main: "worker.js" });
    expect(project.main).toBe("worker.js");
    expect(project.durable_objects.bindings).toEqual([{ name: "ENGINE", class_name: "FsmEngine" }]);
    expect(project.migrations).toEqual([{ tag: "v1", new_sqlite_classes: ["FsmEngine"] }]);
    expect(project.worker_loaders).toEqual([{ binding: "LOADER" }]);
    expect(project.assets).toEqual({ directory: "/tmp/app", binding: "ASSETS" });
  });
});
