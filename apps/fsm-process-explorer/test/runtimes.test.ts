// Which runtimes the apps' end-to-end tests run on (test/runtimes.ts): `FSM_RUNTIMES`, or every
// runtime there is; `cellb` and `cellb-browser` only where CellB is (statewalker/statewalker-root#777,
// #778).
import { describe, expect, it } from "vitest";
import { cellbProject } from "./cellb.ts";
import { SITE, TAB_FILES, tabPath } from "./cellb-browser/site.ts";
import { siteFile } from "./cellb-browser.ts";
import { scaleRuntimeOf, selectRuntimes } from "./runtimes.ts";
import { sparePool } from "./spare-pool.ts";

describe("the runtimes of the apps' end-to-end tests", () => {
  it("are every runtime by default, cellb's only when CellB is there", () => {
    expect(selectRuntimes(undefined, false)).toEqual(["browser", "node", "workerd"]);
    expect(selectRuntimes(undefined, true)).toEqual([
      "browser",
      "node",
      "workerd",
      "cellb",
      "cellb-browser",
    ]);
  });

  it("are the ones FSM_RUNTIMES names, unknown names left out", () => {
    expect(selectRuntimes("workerd, node", false)).toEqual(["workerd", "node"]);
    expect(selectRuntimes("workerd,cellb,nope", true)).toEqual(["workerd", "cellb"]);
  });

  it("refuse cellb named where CellB is not there, saying how to give it", () => {
    expect(() => selectRuntimes("cellb", false)).toThrow(/FSM_CELLB/);
    expect(() => selectRuntimes("cellb-browser", false)).toThrow(/FSM_CELLB/);
    expect(selectRuntimes("cellb-browser", true)).toEqual(["cellb-browser"]);
  });
});

describe("the scale sizes of a runtime", () => {
  it("are its own, cellb's and cellb-browser's workerd's (they run workerd's host)", () => {
    expect(scaleRuntimeOf("browser")).toBe("browser");
    expect(scaleRuntimeOf("node")).toBe("node");
    expect(scaleRuntimeOf("workerd")).toBe("workerd");
    expect(scaleRuntimeOf("cellb")).toBe("workerd");
    expect(scaleRuntimeOf("cellb-browser")).toBe("workerd");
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

describe("the site of the apps' host on CellB in a browser tab", () => {
  const site = { tab: "/tab", project: "/project" };
  it("serves the ServiceWorker at the origin's root and the tab's files under /__cellb/", () => {
    expect(siteFile(site, "/cellb-sw.js")).toBe("/tab/cellb-sw.js");
    expect(siteFile(site, "/__cellb/")).toBe("/tab/index.html");
    expect(siteFile(site, "/__cellb/shard.js")).toBe("/tab/shard.js");
    expect(siteFile(site, "/__cellb/sqlite3.wasm")).toBe("/tab/sqlite3.wasm");
  });

  it("serves each of the tab's files at the path its scripts ask for (site.ts)", () => {
    expect(siteFile(site, SITE.serviceWorker)).toBe(`/tab/${TAB_FILES.serviceWorker}`);
    for (const file of Object.values(TAB_FILES)) {
      expect(siteFile(site, tabPath(file))).toBe(`/tab/${file}`);
    }
  });

  it("serves the built project under /__cellb/project/", () => {
    expect(siteFile(site, "/__cellb/project/cellb.json")).toBe("/project/cellb.json");
    expect(siteFile(site, "/__cellb/project/assets/index.html")).toBe("/project/assets/index.html");
  });

  it("serves nothing else (the project answers the rest in the tab), nor outside its folders", () => {
    expect(siteFile(site, "/")).toBeUndefined();
    expect(siteFile(site, "/engine.json")).toBeUndefined();
    expect(siteFile(site, "/__cellb/../etc/passwd")).toBeUndefined();
    expect(siteFile(site, "/__cellb/project/../../etc/passwd")).toBeUndefined();
  });
});

describe("the spare host of the cellb-browser runtime", () => {
  /** A pool over a stand-in host: each made host is its key and its number. */
  function made(failing: number[] = []) {
    const log: string[] = [];
    let n = 0;
    const pool = sparePool(
      async (key: string) => {
        n += 1;
        log.push(`make ${key}#${n}`);
        if (failing.includes(n)) throw new Error(`cannot start ${key}#${n}`);
        return `${key}#${n}`;
      },
      async (host: string) => {
        log.push(`discard ${host}`);
      },
    );
    return { pool, log };
  }

  it("gives the spare made for the same key, and makes the next one meanwhile", async () => {
    const { pool, log } = made();
    expect(await pool.take("a")).toBe("a#1");
    expect(await pool.take("a")).toBe("a#2");
    expect(log).toEqual(["make a#1", "make a#2", "make a#3"]);
  });

  it("prepares a spare ahead of the first take, once", async () => {
    const { pool, log } = made();
    await pool.prepare("a");
    await pool.prepare("a");
    expect(log).toEqual(["make a#1"]);
    expect(await pool.take("a")).toBe("a#1");
    expect(log).toEqual(["make a#1", "make a#2"]);
  });

  it("discards a spare made for another key", async () => {
    const { pool, log } = made();
    await pool.take("a");
    expect(await pool.take("b")).toBe("b#3");
    await pool.close();
    // The spare is discarded in the background: the order of these is not the point.
    expect([...log].sort()).toEqual(
      ["make a#1", "make a#2", "discard a#2", "make b#3", "make b#4", "discard b#4"].sort(),
    );
  });

  it("gives a spare once it has settled (the engine started), while a prepare waits only for it to be made", async () => {
    const log: string[] = [];
    const settled = new Map<string, () => void>();
    let n = 0;
    const pool = sparePool(
      async (key: string) => `${key}#${++n}`,
      async () => {},
      (host: string) =>
        new Promise<void>((done) =>
          settled.set(host, () => {
            log.push(`settled ${host}`);
            done();
          }),
        ),
    );
    await pool.prepare("a");
    // Settling starts once the spare is made, ahead of the take.
    expect([...settled.keys()]).toEqual(["a#1"]);
    expect(log).toEqual([]);
    const taken = pool.take("a").then((host) => log.push(`taken ${host}`));
    await new Promise((done) => setTimeout(done, 10));
    expect(log).toEqual([]);
    settled.get("a#1")?.();
    await taken;
    expect(log).toEqual(["settled a#1", "taken a#1"]);
  });

  it("gives a spare whose settling failed: the test meets the failure, not the pool", async () => {
    const pool = sparePool(
      async (key: string) => key,
      async () => {},
      async () => {
        throw new Error("the engine did not start");
      },
    );
    await expect(pool.take("a")).resolves.toBe("a");
  });

  it("starts afresh when the spare failed, and fails when a fresh one fails", async () => {
    const { pool } = made([2, 4]);
    expect(await pool.take("a")).toBe("a#1");
    // The spare (#2) failed: a fresh one (#3), and the next spare (#4) fails too.
    expect(await pool.take("a")).toBe("a#3");
    await expect(pool.take("a")).resolves.toBe("a#5");
    const broken = made([1]);
    await expect(broken.pool.take("a")).rejects.toThrow("cannot start a#1");
  });
});
