import type { StateContext } from "@statewalker/fsm-process.core";

export function Both(ctx: StateContext) {
  ctx.spawn("first", { process: "Hello" });
  ctx.spawn("second", { process: "Hello" });
}
