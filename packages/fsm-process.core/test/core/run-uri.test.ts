// Run URIs: `run:<instance path>/<file path>[?at=<stamp>]` names a file of a run, and nothing
// outside it.
import { describe, expect, it } from "vitest";
import { formatRunUri, parseRunUri, runUriPath } from "../../src/core/index.ts";

describe("run URIs", () => {
  it("name an instance's own files and its inputs, or the run's shared data", () => {
    expect(parseRunUri("run:root/data/report.md")).toEqual({
      scope: "root",
      path: "data/report.md",
    });
    expect(parseRunUri("run:root.2.1/inputs/scans/a%20b.pdf")).toEqual({
      scope: "root.2.1",
      path: "inputs/scans/a b.pdf",
    });
    expect(parseRunUri("run:shared/notes/x.json")).toEqual({
      scope: "shared",
      path: "notes/x.json",
    });
  });

  it("read a file as it was at a history entry with ?at=", () => {
    const at = "20260101T000000000Z-000003";
    expect(parseRunUri(`run:root/data/a.md?at=${at}`)).toEqual({
      scope: "root",
      path: "data/a.md",
      at,
    });
  });

  it("give the path in the run repository", () => {
    expect(runUriPath({ scope: "root.1", path: "inputs/r/x.pdf" })).toBe(
      "instances/root.1/inputs/r/x.pdf",
    );
    expect(runUriPath({ scope: "shared", path: "a.md" })).toBe("shared/a.md");
  });

  it("are formatted back, each segment encoded", () => {
    const uri = formatRunUri({
      scope: "root",
      path: "inputs/r/a b#?.pdf",
      at: "20260101T000000000Z-000001",
    });
    expect(uri).toBe("run:root/inputs/r/a%20b%23%3F.pdf?at=20260101T000000000Z-000001");
    expect(parseRunUri(uri)?.path).toBe("inputs/r/a b#?.pdf");
  });

  it.each([
    ["another scheme", "file:///etc/passwd"],
    ["an absolute path", "run:/root/data/a.md"],
    ["a parent folder", "run:root/data/../../x"],
    ["an encoded parent folder", "run:root/data/%2E%2E/x"],
    ["an encoded slash", "run:root/data/a%2F..%2Fb"],
    ["a backslash", "run:root/data/a\\b"],
    ["an empty segment", "run:root/data//a"],
    ["a dot segment", "run:root/./data/a"],
    ["no file", "run:root/data"],
    ["not an instance", "run:evil/data/a"],
    ["the instance's log", "run:root/log/x.jsonl"],
    ["its snapshot", "run:root/snapshot.json"],
    ["git's folder", "run:shared/../.git/config"],
    ["a bad stamp", "run:root/data/a?at=yesterday"],
    ["another query", "run:root/data/a?x=1"],
    ["a fragment", "run:root/data/a#x"],
    ["bad encoding", "run:root/data/%zz"],
  ])("refuse %s", (_name, uri) => {
    expect(parseRunUri(uri)).toBeUndefined();
  });
});
