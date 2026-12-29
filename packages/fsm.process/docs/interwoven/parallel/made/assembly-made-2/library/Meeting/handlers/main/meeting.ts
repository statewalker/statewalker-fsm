import { call, change } from "../../lib/facts.ts";
import { hasVote, members } from "../../lib/house.ts";
import { read } from "../../lib/send.ts";

const write = (ctx, key, fact) => change(ctx, "assembly", key, (old) => old ?? fact);

export const Drawing = (ctx) =>
  void call(ctx, "agenda", "documents.make", { kind: "agenda", about: null, data: { motions: ctx.variables.agenda } }, `agenda:${ctx.variables.meeting}`);

export async function Inviting(ctx) {
  await write(ctx, "invitation", { to: members(await read(ctx, "said-members")) });
}

// every member who has a vote at this moment, has said neither yes nor no, and has given no proxy
export async function Reminding(ctx) {
  const all = await read(ctx, "said-members");
  const proxies = await read(ctx, "proxies");
  const date = (await read(ctx, "said-meeting")).g.date;
  const to = Object.keys(all).filter((id) => hasVote(all[id], Number.MAX_VALUE, date) && all[id].coming === undefined && !proxies[id]?.to);
  await write(ctx, "reminder", { to });
}

export async function InvitingAgain(ctx) {
  await write(ctx, "second", { to: members(await read(ctx, "said-members")), motions: ctx.variables.agenda });
}

export const Over = (ctx) => write(ctx, "over", true);
