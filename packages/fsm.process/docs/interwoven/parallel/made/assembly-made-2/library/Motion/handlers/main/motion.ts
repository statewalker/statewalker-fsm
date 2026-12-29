// What became of the motion, in one fact; and with it who is to hear of it.
import { call, change } from "../../lib/facts.ts";
import { members } from "../../lib/house.ts";
import { read } from "../../lib/send.ts";

const TO_ALL = ["motion-withdrawn", "motion-stands", "agenda-changed"];

async function write(ctx, is) {
  const { motion, step, maker, text, after, session, tell } = ctx.variables;
  const to = TO_ALL.includes(tell) ? members(await read(ctx, "said-members")) : [maker];
  const sent = (await read(ctx, "said-motions"))[motion].sent;
  await change(ctx, "motions", motion, (old) => {
    if (old?.step > step) return undefined;
    const id = `motion:${motion}:${step}`;
    const news = old?.news ?? [];
    const more = tell && !news.some((x) => x.id === id) ? [{ id, kind: tell, about: motion, to }] : [];
    return { is, step, maker, text, sent, after, session, news: [...news, ...more] };
  });
}

export const Drafted = (ctx) => write(ctx, "drafted");
export const SetAside = (ctx) => write(ctx, "setAside");
export const Listed = (ctx) => write(ctx, "listed");
export const Withdrawn = (ctx) => write(ctx, "withdrawn");
export const Sitting = (ctx) => write(ctx, "sitting");
export const Decided = (ctx) => write(ctx, "decided");
export const Late = (ctx) => write(ctx, "late");
export const LeftOut = (ctx) => write(ctx, "out");
export const Dead = (ctx) => write(ctx, "dead");

export const Redrawing = (ctx) =>
  void call(
    ctx,
    "agenda",
    "documents.make",
    { kind: "agenda", about: null, data: { motions: ctx.variables.agenda } },
    `agenda:${ctx.variables.motion}:${ctx.variables.step}`,
  );
