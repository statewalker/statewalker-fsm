import type { StateContext } from "@statewalker/fsm-process.core";

export async function Greet(ctx: StateContext) {
  await ctx.ask("ack");
  return "done";
}
