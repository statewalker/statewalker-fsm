// The owners statewalker/statewalker-root#669's isolation audit routed hand-built shapes through.
import { describe, expect, it } from "vitest";
import { RUN_INDEX, runIndexFile, runIndexPath, runOfIndexFile } from "../../src/core/layout.ts";
import {
  BUNDLE_FILES,
  BundleLoadError,
  decodeBundleManifest,
} from "../../src/definitions/index.ts";
import { requestAddressOf } from "../../src/hitl/surface-model.ts";

describe("the run index's files", () => {
  it("a file of the run index, by its name, is the path its run's entry has", () => {
    expect(runIndexFile("0000000000000005-r1.json")).toBe(runIndexPath("r1", 5));
    expect(runIndexFile("r1.json").startsWith(`${RUN_INDEX}/`)).toBe(true);
    expect(runOfIndexFile("r1.json")).toBe("r1");
  });
});

describe("a bundle's manifest", () => {
  it("decodes the stored manifest", () => {
    const manifest = decodeBundleManifest('{"name":"p","bundleFormat":1}');
    expect(manifest.name).toBe("p");
  });

  it("refuses text that does not parse or is not an object, naming the file", () => {
    for (const text of ["{", "null", "[1]", '"x"']) {
      expect(() => decodeBundleManifest(text), text).toThrow(BundleLoadError);
      expect(() => decodeBundleManifest(text), text).toThrow(BUNDLE_FILES.manifest);
    }
  });
});

describe("a request's address", () => {
  it("names an open request as instance/state/key", () => {
    expect(requestAddressOf("root.1", { state: "Review", key: "approve" })).toBe(
      "root.1/Review/approve",
    );
  });
});
