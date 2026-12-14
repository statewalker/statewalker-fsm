import * as coreViews from "@statewalker/fsm-process.core/views";
import { describe, expect, it } from "vitest";
import pkg from "../../package.json";
import * as main from "../../src/index.ts";
import * as views from "../../src/view-renderer/index.ts";

// The renderer is the `./views` entry, and only it (statewalker/statewalker-fsm#200); it renders
// the view objects of `@statewalker/fsm-process.core/views`.
describe("the views entry", () => {
  it("is ./views, served from src/view-renderer", () => {
    expect(pkg.exports["./views"]).toMatchObject({
      source: "./src/view-renderer/index.ts",
      import: "./dist/views/index.js",
    });
  });

  it("holds the renderer, which the main entry does not re-export", () => {
    for (const name of ["ViewsSurfaces", "ViewsSurface", "SurfaceMirror", "createRegistry"]) {
      expect(views, name).toHaveProperty(name);
      expect(main, name).not.toHaveProperty(name);
    }
  });

  it("reads the view objects from fsm-process.core's views entry", () => {
    expect(typeof coreViews.ClientStub).toBe("function");
  });
});
