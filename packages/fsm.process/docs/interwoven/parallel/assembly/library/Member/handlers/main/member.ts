import { call } from "../../lib/facts.ts";
import { tell } from "../../lib/mail.ts";

export async function Tell(ctx) {
  const { member, tell: t, told } = ctx.variables;
  await tell(ctx, "mail", member, t.kind, t.about, told.at(-1), t.data);
}
export function Telephone(ctx) {
  const { member } = ctx.variables;
  call(ctx, "mail", "office.task", { kind: "telephone", member, about: null, data: {} }, `telephone:${member}`);
}
