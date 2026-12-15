import { describe, expect, it } from "vitest";
import pkg from "../../package.json";
import * as main from "../../src/index.ts";
import * as views from "../../src/view-renderer/index.ts";

// The renderer is @statewalker/webrun-views-react (statewalker/statewalker-root#800); this
// package's `./views` entry re-exports it, drawn in the shadcn look: its own basic components and
// chrome, the default of a list or mirror given no registry.
describe("the views entry", () => {
  it("is ./views, served from src/view-renderer", () => {
    expect(pkg.exports["./views"]).toMatchObject({
      source: "./src/view-renderer/index.ts",
      import: "./dist/views/index.js",
    });
    expect(pkg.dependencies["@statewalker/webrun-views-react"]).toBeDefined();
  });

  it("holds the renderer, which the main entry does not re-export", () => {
    for (const name of ["ViewsSurfaces", "ViewsSurface", "SurfaceMirror", "createRegistry"]) {
      expect(views, name).toHaveProperty(name);
      expect(main, name).not.toHaveProperty(name);
    }
  });

  it("registers the shadcn chrome with the basic components", () => {
    expect(views.createRegistry().chrome).toEqual(views.shadcnChrome);
    expect(views.createRegistry().chrome).not.toEqual(views.plainChrome);
  });
});
