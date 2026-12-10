import type { StateContext } from "@statewalker/fsm-process.core";

// The Expense process's handlers open its asks; its triggers observe the answers.

export async function Describe(ctx: StateContext) {
  await ctx.ask("details");
}

export async function Attach(ctx: StateContext) {
  await ctx.ask("receipt");
}

export async function Approve(ctx: StateContext) {
  const { title, amount } = (ctx.variables.expense ?? {}) as { title?: string; amount?: number };
  await ctx.files.write(
    "summary.md",
    `# ${title}\n\nAmount: **${amount}** ${ctx.variables.currency ?? ""}\n`,
  );
  ctx.show("summary", { kind: "file", path: "summary.md", label: "Summary" });
  await ctx.ask("ok");
}
