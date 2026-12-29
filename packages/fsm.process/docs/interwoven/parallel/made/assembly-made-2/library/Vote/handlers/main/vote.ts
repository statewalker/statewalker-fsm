import { call, change } from "../../lib/facts.ts";
import { read } from "../../lib/send.ts";

const note = (ctx, fact) => change(ctx, "votes", ctx.variables.vote, (old) => ({ ...old, ...fact }));
const noQuorum = async (ctx, when) => {
  const { motion, vote } = ctx.variables;
  await note(ctx, { opening: when === "open" ? "no-quorum" : "open", settled: true });
  call(ctx, "noQuorum", "hall.tell", { kind: "no-quorum", about: motion, data: {} }, `noquorum:${vote}:${when}`);
};

export const Open = (ctx) => note(ctx, { opening: "open" });
export const NoQuorumAtOpening = (ctx) => noQuorum(ctx, "open");
export const NoQuorumAtClosing = (ctx) => noQuorum(ctx, "close");
export async function NoVote(ctx) {
  const { vote, step } = ctx.variables;
  await change(ctx, "votes", vote, (old) => ({ ...old, opening: old?.opening ?? "none", settled: true, step }));
}

export async function Counted(ctx) {
  const { motion, vote } = ctx.variables;
  const cast = Object.values(await read(ctx, "ballots")).filter((b) => b.ok && b.vote === vote);
  const count = (choice) => cast.filter((b) => b.choice === choice).length;
  const [yes, no, abstain] = ["yes", "no", "abstain"].map(count);
  const m = (await read(ctx, "said-motions"))[motion];
  const passed = m.changesArticles ? yes + no > 0 && yes * 4 >= (yes + no) * 3 : yes > no;
  const session = (await read(ctx, "said-votes"))[vote].session;
  await change(ctx, "results", motion, (old) => old ?? { yes, no, abstain, passed, session, vote });
  await note(ctx, { settled: true });
}

const data = async (ctx) => {
  const { yes, no, abstain, passed } = (await read(ctx, "results"))[ctx.variables.motion];
  return { yes, no, abstain, passed };
};
export async function Documenting(ctx) {
  const { motion } = ctx.variables;
  call(ctx, "document", "documents.make", { kind: "result", about: motion, data: await data(ctx) }, `result:${motion}`);
}
export async function Telling(ctx) {
  const { motion } = ctx.variables;
  call(ctx, "result", "hall.tell", { kind: "result", about: motion, data: await data(ctx) }, `tell-result:${motion}`);
}
