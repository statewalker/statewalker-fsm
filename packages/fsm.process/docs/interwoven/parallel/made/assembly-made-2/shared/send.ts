// What we mail to a member; who has no mail address gets a letter from the office, for everything.
import { call } from "./facts.ts";

// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
export async function send(ctx: any, job: string, member: string, letter: { kind: string; about?: string; data?: object }, key: string) {
  const all = JSON.parse((await ctx.shared.read("said-members.json"))?.content ?? "{}");
  const { kind, about = null, data = {} } = letter;
  if (all[member]?.email) call(ctx, job, "mail.send", { to: member, kind, about, data }, key);
  else call(ctx, job, "office.task", { kind: "letter", member, about, data: { ...data, kind } }, key);
}

/** One shared file, as a handler reads it. */
// biome-ignore lint/suspicious/noExplicitAny: facts are plain JSON
export const read = async (ctx: any, file: string): Promise<Record<string, any>> =>
  JSON.parse((await ctx.shared.read(`${file}.json`))?.content ?? "{}");
