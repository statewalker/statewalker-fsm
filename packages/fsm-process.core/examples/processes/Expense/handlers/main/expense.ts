// The Expense process's handlers: each state asks its question; the triggers (triggers/) read the
// answer and propose the event it decides.
type Answer = { action: "accept"; value: Record<string, unknown> } | { action: "decline" };
type Context = { variables: Record<string, unknown>; ask(id: string): Promise<Answer> };

export async function Collect(ctx: Context) {
  const answer = await ctx.ask("details");
  if (answer.action === "accept") ctx.variables.expense = answer.value;
}

export async function Review(ctx: Context) {
  await ctx.ask("ok").catch(() => {});
}
