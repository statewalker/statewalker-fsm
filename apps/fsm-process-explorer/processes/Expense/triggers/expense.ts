import type { StateContext } from "@statewalker/fsm-process.core";

export async function Describe(ctx: StateContext) {
  const answer = await ctx.ask("details");
  if (answer.action === "decline") return "declined";
  ctx.variables.expense = answer.value;
  return "described";
}

export async function Attach(ctx: StateContext) {
  const answer = await ctx.ask("receipt");
  ctx.variables.receipt = answer.value;
  return "attached";
}

export async function Approve(ctx: StateContext) {
  const { title, amount } = ctx.variables.expense ?? {};
  await ctx.files.write(
    "summary.md",
    `# ${title}\n\nAmount: **${amount}** ${ctx.variables.currency ?? ""}\n`,
  );
  await ctx.show("summary", { kind: "file", path: "summary.md", label: "Summary" });
  const answer = await ctx.ask("ok");
  if (answer.action === "decline") return "declined";
  return answer.value.decision;
}

export async function* Done() {
  yield "closed";
}
