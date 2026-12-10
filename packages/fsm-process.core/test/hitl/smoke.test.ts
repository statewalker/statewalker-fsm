import { ViewHub, ViewObject } from "@statewalker/shared-views";
import { expect, it } from "vitest";

it("shared-views resolves from source", () => {
  const hub = new ViewHub();
  hub.publish(new ViewObject("a"));
  expect(hub.list()).toHaveLength(1);
});
