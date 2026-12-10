// The Expense process's triggers: each asks, then proposes the event its answer decides.
type Answer = { action: "accept"; value: Record<string, unknown> } | { action: "decline" };
type Context = { variables: Record<string, unknown>; ask(id: string): Promise<Answer> };

export async function Collect(ctx: Context) {
  const answer = await ctx.ask("details");
  if (answer.action === "accept") ctx.variables.expense = answer.value;
  return "collected";
}

export async function Review(ctx: Context) {
  const answer = await ctx.ask("ok");
  if (answer.action === "decline") return "declined";
  return answer.value.decision as string;
}
