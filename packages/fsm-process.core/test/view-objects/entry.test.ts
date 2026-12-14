import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as main from "../../src/index.ts";
import * as views from "../../src/view-objects/index.ts";

// The view objects are the `./views` entry, and only it (the human's decision on
// statewalker/statewalker-fsm#200): the folder can move to a package of its own by changing only
// the imports of that subpath.
const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

describe("the views entry", () => {
  it("is ./views, served from src/view-objects", () => {
    expect(pkg.exports["./views"]).toMatchObject({
      source: "./src/view-objects/index.ts",
      import: "./dist/views/index.js",
    });
  });

  it("holds the view names, which the main entry does not re-export", () => {
    for (const name of [
      "ClientStub",
      "ViewHub",
      "ViewObject",
      "serve",
      "defineViewType",
      "ui",
      "bind",
    ]) {
      expect(views, name).toHaveProperty(name);
      expect(main, name).not.toHaveProperty(name);
    }
  });
});
