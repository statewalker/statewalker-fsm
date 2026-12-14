// The frame checks the hitl tests rely on do refuse what web_core refuses.

import { expect, it } from "vitest";
import { VIEWS_CATALOG_ID } from "../../src/view-objects/index.ts";
import { frameProblem, renderer } from "./support.ts";

it("refuses a frame outside web_core's schemas, and a surface its processor cannot take", () => {
  expect(frameProblem("in", { version: "1.0", nonsense: {} })).toBeDefined();
  const problems: string[] = [];
  const render = renderer(problems);
  render({
    version: "1.0",
    createSurface: { surfaceId: "s", catalogId: VIEWS_CATALOG_ID },
  });
  expect(problems).toEqual([]);
  render({
    version: "1.0",
    updateComponents: {
      surfaceId: "s",
      components: [{ id: "root", component: "NoSuchThing" }],
    },
  });
  expect(problems.length).toBeGreaterThan(0);
});
