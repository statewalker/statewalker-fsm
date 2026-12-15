import { describe, expect, it } from "vitest";
import {
  draftPropertyOf,
  parseSurfaceId,
  requestDraftPath,
  surfaceIdOf,
} from "../../src/hitl/index.ts";

describe("request surfaces", () => {
  it("builds and parses surface ids", () => {
    const id = surfaceIdOf("root.2", { state: "Review", visit: 3, key: "approve" });
    expect(id).toBe("root.2/Review/3/approve");
    expect(parseSurfaceId(id)).toEqual({
      instance: "root.2",
      state: "Review",
      visit: 3,
      key: "approve",
    });
    for (const bad of ["root/Review/0/k", "root/Review/1", "root//1/k", "a/b/c/d/e"]) {
      expect(parseSurfaceId(bad), bad).toBeUndefined();
    }
  });

  it("encodes a property in its draft path and reads it back", () => {
    expect(requestDraftPath("a/b~c")).toBe("/draft/a~1b~0c");
    expect(draftPropertyOf(requestDraftPath("a/b~c"))).toBe("a/b~c");
    expect(draftPropertyOf("files")).toBe("files");
  });
});
