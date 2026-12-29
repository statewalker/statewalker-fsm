import { call } from "./facts.ts";

/** One message to a member for one reason (`why` makes it once): a mail, a letter from the office to those without an
 *  address, nothing to those who have left. */
export async function tell(ctx, name, to, kind, about, why, data = {}) {
  const said = JSON.parse((await ctx.shared.read("said-members.json")).content)[to] ?? [];
  if (said.some((e) => e.type === "member.left")) return;
  const key = `${kind}:${to}:${why}`;
  if (said.find((e) => e.type === "member.joined")?.email) call(ctx, name, "mail.send", { to, kind, about, data }, key);
  else call(ctx, name, "office.task", { kind: "letter", member: to, about, data: { ...data, kind } }, key);
}
