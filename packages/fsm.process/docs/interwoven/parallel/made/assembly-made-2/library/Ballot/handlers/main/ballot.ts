import { call, change } from "../../lib/facts.ts";

const write = (ctx) => change(ctx, "ballots", ctx.variables.ballot, (old) => old ?? ctx.variables.cast);
export const Counted = write;
export const Repeated = write;
export async function Refused(ctx) {
  const { cast, key } = ctx.variables;
  await write(ctx);
  call(ctx, "hall", "hall.tell", { kind: "ballot-refused", about: cast.motion, data: { by: cast.by, for: cast.for } }, key);
}
