import { call, change } from "../../lib/facts.ts";
import { members } from "../../lib/house.ts";
import { read } from "../../lib/send.ts";

export async function Making(ctx) {
  const { session, version, seen } = ctx.variables;
  const results = await read(ctx, "results");
  const motions = await read(ctx, "said-motions");
  const list = Object.keys(results)
    .filter((t) => results[t].session === session)
    .sort((a, b) => motions[a].sent - motions[b].sent)
    .map((motion) => ({ motion, passed: results[motion].passed }));
  const corrections = ((await read(ctx, "said-minutes"))[session]?.corrections ?? []).filter((c) => c.n <= seen).map((c) => c.text);
  const data = corrections.length ? { results: list, corrections } : { results: list };
  call(ctx, "minutes", "documents.make", { kind: "minutes", about: null, data }, `minutes:${session}:${version}`);
}

export function Asking(ctx) {
  const { session, version, asks = 0 } = ctx.variables;
  call(ctx, "sign", "office.task", { kind: "sign-minutes", member: null, about: null, data: {} }, `sign:${session}:${version}:${asks}`);
}

export async function Signed(ctx) {
  const to = members(await read(ctx, "said-members"));
  await change(ctx, "assembly", `minutes${ctx.variables.session}`, (old) => old ?? { to });
}
