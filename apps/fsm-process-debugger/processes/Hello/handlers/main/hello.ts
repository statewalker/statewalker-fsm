import type { StateContext } from "@statewalker/fsm-process.core";

export function Greet(ctx: StateContext) {
  ctx.form("ack");
}
