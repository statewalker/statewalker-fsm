// Instances nested deeper than a file name can hold (statewalker-fsm#216, problem 2; the human's
// choice B1): an instance folder is named by its instance path up to 254 characters, and by its
// hash beyond, with `instance.id` naming its instance (core/layout.ts).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { runShape } from "../src/conformance/index.ts";
import {
  filesRunStore,
  INSTANCE_FOLDER_LIMIT,
  instanceFolderName,
  instanceIdPath,
  instanceOfFolder,
  instancePath,
  parseRunPath,
  type RunStore,
} from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

/** An instance path nested `depth` levels below the root: `root.1.1…`. */
const nested = (depth: number) => `root${".1".repeat(depth)}`;

/** A store refusing a path whose name has more than 255 bytes, as Node's file systems do. */
function nameLimited(store: RunStore): RunStore {
  const encoder = new TextEncoder();
  const check = (path: string) => {
    for (const name of path.split("/")) {
      if (encoder.encode(name).byteLength > 255) {
        throw Object.assign(new Error(`ENAMETOOLONG: name too long, open '${path}'`), {
          code: "ENAMETOOLONG",
        });
      }
    }
  };
  const files = new Proxy(store.files, {
    get(target, name, receiver) {
      const value = Reflect.get(target, name, receiver);
      if (typeof value !== "function") return value;
      return (path: unknown, ...rest: unknown[]) => {
        if (typeof path === "string") check(path);
        return value.call(target, path, ...rest);
      };
    },
  });
  return { ...store, files };
}

describe("instance folders (statewalker-fsm#216)", () => {
  it("are named by the instance path up to the limit, by its hash beyond", () => {
    expect(INSTANCE_FOLDER_LIMIT).toBe(254);
    const short = nested(125); // 254 characters: the longest named by its path
    expect(short.length).toBe(254);
    expect(instanceFolderName(short)).toBe(short);
    expect(instancePath(short)).toBe(`instances/${short}`);
    expect(instanceIdPath(short)).toBeUndefined();
    const deep = nested(126);
    const name = instanceFolderName(deep);
    expect(name).toMatch(/^~[0-9a-f]{40}$/);
    expect(instanceFolderName(deep)).toBe(name);
    expect(instanceFolderName(nested(127))).not.toBe(name);
    expect(instancePath(deep)).toBe(`instances/${name}`);
    expect(instanceIdPath(deep)).toBe(`instances/${name}/instance.id`);
    expect(parseRunPath(`instances/${name}/instance.id`)).toEqual({
      kind: "instance-id",
      folder: name,
    });
    expect(parseRunPath(`instances/${name}/snapshot.json`)).toEqual({
      kind: "snapshot",
      instance: name,
    });
  });

  it("give back their instance: a hashed one through its instance.id", async () => {
    const deep = nested(130);
    const name = instanceFolderName(deep);
    const files: Record<string, string> = { [`instances/${name}/instance.id`]: `${deep}\n` };
    const read = async (path: string) => files[path];
    expect(await instanceOfFolder("root.2.1", read)).toBe("root.2.1");
    expect(await instanceOfFolder(name, read)).toBe(deep);
    // Not an instance folder, or a hashed one whose file names another instance.
    expect(await instanceOfFolder("tmp", read)).toBeUndefined();
    files[`instances/${name}/instance.id`] = `${nested(131)}\n`;
    expect(await instanceOfFolder(name, read)).toBeUndefined();
  });

  it("let a run nest past 126 levels (ids over 254 characters) on a store that limits names to 255 bytes", async () => {
    const m = await runShape(
      { bundler: nodeBundler(), runStore: () => nameLimited(filesRunStore(new MemFilesApi())) },
      { width: 1, depth: 127 },
    );
    expect(m.instances).toBe(128);
  }, 10_000);
});
