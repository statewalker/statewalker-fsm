import { change } from "../../lib/facts.ts";
import { isMember } from "../../lib/house.ts";
import { read } from "../../lib/send.ts";

const news = (old, me, step, kind) => [...(old?.news ?? []), { id: `proxy:${me}:${step}`, kind, to: [me] }];

// One change of the whole book: two that want the same holder are decided one after the other.
export async function Judging(ctx) {
  const { member: me, step, offer } = ctx.variables;
  const members = await read(ctx, "said-members");
  await change(ctx, "proxies", me, (old, all) => {
    if (old?.step >= step) return undefined;
    const held = Object.keys(all).filter((g) => g !== me && all[g].to === offer.to && !(members[g]?.left <= offer.n)).length;
    const ok = !offer.late && offer.to !== me && isMember(members[offer.to], offer.n) && held < 2;
    const again = !ok && old?.refused === offer.to; // the same, refused already
    return {
      to: ok ? offer.to : (old?.to ?? null),
      step,
      ok,
      refused: ok ? null : offer.to,
      news: again ? (old.news ?? []) : news(old, me, step, ok ? "proxy-accepted" : "proxy-refused"),
    };
  });
}

const end = (ctx, kind) => {
  const { member: me, step } = ctx.variables;
  return change(ctx, "proxies", me, (old) =>
    old?.step >= step ? undefined : { ...old, to: null, refused: null, step, news: kind ? news(old, me, step, kind) : (old?.news ?? []) },
  );
};
export const Releasing = (ctx) => end(ctx);
export const Voiding = (ctx) => end(ctx, "proxy-void");
