import { describe, expect, it } from "vitest";
import {
  affects,
  covers,
  dataKey,
  folderPattern,
  isDataKey,
  isWatch,
  listCovered,
  parseKey,
} from "../../src/definitions/index.ts";

describe("data keys", () => {
  it("are <kind>:<path>, and the clock", () => {
    expect(parseKey("var:order.total")).toEqual({ kind: "var", path: "order.total" });
    expect(parseKey("file:/inbox/a.txt")).toEqual({ kind: "file", path: "/inbox/a.txt" });
    expect(parseKey("shared:/votes.json")).toEqual({ kind: "shared", path: "/votes.json" });
    expect(parseKey("form:details")).toEqual({ kind: "form", path: "details" });
    expect(parseKey("child:root.1")).toEqual({ kind: "child", path: "root.1" });
    expect(parseKey("state:enteredAt")).toEqual({ kind: "state", path: "enteredAt" });
    expect(parseKey("clock")).toEqual({ kind: "clock", path: "" });
    expect(() => parseKey("nope:x")).toThrow(/not a data key/);
    expect(() => parseKey("var")).toThrow(/not a data key/);
  });

  it("are built from a kind and a path; file and shared paths start with a slash", () => {
    expect(dataKey("var", "order")).toBe("var:order");
    expect(dataKey("file", "draft.md")).toBe("file:/draft.md");
    expect(dataKey("file", "/draft.md")).toBe("file:/draft.md");
    expect(dataKey("shared", "votes.json")).toBe("shared:/votes.json");
    expect(dataKey("clock")).toBe("clock");
    expect(folderPattern("file:/inbox/")).toBe("file:/inbox/*");
    expect(folderPattern("file:/inbox")).toBe("file:/inbox/*");
    expect(folderPattern("child:")).toBe("child:*");
  });

  it("tells keys and watches from other strings", () => {
    expect(isDataKey("var:a")).toBe(true);
    expect(isDataKey("clock")).toBe(true);
    expect(isDataKey("var:*")).toBe(false);
    expect(isDataKey("file:inbox")).toBe(false);
    expect(isDataKey("bogus")).toBe(false);
    expect(isWatch("var:*")).toBe(true);
    expect(isWatch("file:/inbox/*")).toBe(true);
    expect(isWatch("form:details")).toBe(true);
    expect(isWatch("file:/a/*/b")).toBe(false);
    // File and shared paths stay inside their folder: no `.` or `..` segments, no backslashes.
    for (const key of [
      "file:/../x",
      "file:/a/../../b",
      "shared:/./x",
      "file:/a\\b",
      "file:/a//b",
    ]) {
      expect(isDataKey(key), key).toBe(false);
    }
    expect(isWatch("file:/../*")).toBe(false);
    expect(isWatch("shared:/../../*")).toBe(false);
    expect(isWatch("var:")).toBe(false);
    // Kind patterns are for flat kinds; files and shared data are watched by folder.
    expect(isWatch("child:*")).toBe(true);
    expect(isWatch("job:*")).toBe(true);
    expect(isWatch("job:notify")).toBe(true);
    expect(isWatch("form:*")).toBe(true);
    expect(isWatch("file:*")).toBe(false);
    expect(isWatch("shared:*")).toBe(false);
    expect(isWatch("clock:*")).toBe(false);
  });

  it("read the summary of a state's children as children:<state> (statewalker-fsm#280)", () => {
    expect(parseKey("children:Spread")).toEqual({ kind: "children", path: "Spread" });
    expect(dataKey("children", "Spread")).toBe("children:Spread");
    expect(isDataKey("children:Spread")).toBe(true);
    expect(isWatch("children:Spread")).toBe(true);
    // A summary is one key per state: no kind pattern.
    expect(isWatch("children:*")).toBe(false);
    expect(affects("children:Spread", "children:Spread")).toBe(true);
    expect(affects("children:Other", "children:Spread")).toBe(false);
    expect(covers("children:Spread", ["children:Spread"])).toBe(true);
    expect(covers("children:Spread", ["child:*"])).toBe(false);
  });

  describe("affects: whether a change of a key may change what a watch sees", () => {
    it("matches a key, and a key above or below it", () => {
      expect(affects("var:order", "var:order")).toBe(true);
      expect(affects("var:order", "var:order.total")).toBe(true);
      expect(affects("var:order.total", "var:order")).toBe(true);
      expect(affects("var:orders", "var:order")).toBe(false);
      expect(affects("file:/a/b.txt", "file:/a")).toBe(true);
      expect(affects("file:/ab", "file:/a")).toBe(false);
      expect(affects("shared:/a", "file:/a")).toBe(false);
    });

    it("matches a folder pattern for any key below the folder", () => {
      expect(affects("file:/inbox/a.txt", "file:/inbox/*")).toBe(true);
      expect(affects("file:/inbox/sub/a.txt", "file:/inbox/*")).toBe(true);
      expect(affects("file:/inbox", "file:/inbox/*")).toBe(true);
      expect(affects("file:/inboxes/a.txt", "file:/inbox/*")).toBe(false);
      expect(affects("file:/a.txt", "file:/*")).toBe(true);
    });

    it("matches a kind pattern for every key of the kind", () => {
      expect(affects("child:root.1", "child:*")).toBe(true);
      expect(affects("form:x", "child:*")).toBe(false);
    });

    it("matches the clock only for the clock", () => {
      expect(affects("clock", "clock")).toBe(true);
      expect(affects("clock", "var:*")).toBe(false);
      expect(affects("var:a", "clock")).toBe(false);
    });
  });

  describe("covers: whether a read is inside the declared watches", () => {
    it("allows a watched key and paths below it", () => {
      expect(covers("var:order", ["var:order"])).toBe(true);
      expect(covers("var:order.total", ["var:order"])).toBe(true);
      expect(covers("var:order", ["var:order.total"])).toBe(false);
      expect(covers("var:other", ["var:order"])).toBe(false);
    });

    it("does not cover a file below a watched file or shared key (#335)", () => {
      // A folder watched as a key (no /*): its files are other keys, which the trigger never got.
      expect(covers("shared:/gate/a.json", ["shared:/gate"])).toBe(false);
      expect(covers("file:/inbox/a.txt", ["file:/inbox"])).toBe(false);
      expect(covers("file:/inbox/a.txt", ["file:/inbox/a.txt"])).toBe(true);
      expect(covers("shared:/gate", ["shared:/gate"])).toBe(true);
    });

    it("allows every key of a watched kind", () => {
      expect(covers("child:root.1", ["child:*"])).toBe(true);
      expect(covers("var:a.b", ["var:*"])).toBe(true);
    });

    it("allows a folder's listing, not its files' content", () => {
      expect(covers("file:/inbox/a.txt", ["file:/inbox/*"])).toBe(false);
      expect(listCovered("file:/inbox", ["file:/inbox/*"])).toBe(true);
      expect(listCovered("file:/inbox/", ["file:/inbox/*"])).toBe(true);
      expect(listCovered("file:/other", ["file:/inbox/*"])).toBe(false);
      expect(listCovered("child:", ["child:*"])).toBe(true);
    });

    it("always allows the visit's own state data; the clock only when watched", () => {
      expect(covers("state:enteredAt", [])).toBe(true);
      expect(covers("clock", [])).toBe(false);
      expect(covers("clock", ["clock"])).toBe(true);
    });
  });
});
