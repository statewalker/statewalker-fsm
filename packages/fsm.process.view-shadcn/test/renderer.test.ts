import { describe, expect, it } from "vitest";
import pkg from "../package.json";
import * as main from "../src/index.ts";

// The renderer of the view objects' surfaces is @statewalker/webrun-views-react, which draws with
// shadcn/ui itself (statewalker/statewalker-root#800): this package keeps no copy of it, no
// `./views` entry, and does not re-export it.
describe("the renderer", () => {
  it("is the webrun-views-react dependency, with no ./views entry of this package's own", () => {
    expect(pkg.dependencies["@statewalker/webrun-views-react"]).toBeDefined();
    expect((pkg.exports as Record<string, unknown>)["./views"]).toBeUndefined();
  });

  it("is not re-exported by the main entry", () => {
    for (const name of ["ViewsSurfaces", "ViewsSurface", "SurfaceMirror", "createRegistry"]) {
      expect(main, name).not.toHaveProperty(name);
    }
  });
});
