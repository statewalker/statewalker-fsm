// Purchase handlers: each person's step opens its form; nothing waits here.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, overrides?: { message?: string }): unknown;
};
const fmt = (r: any) => (r ? `"${r.item}" for ${r.amountEur} EUR (reason: ${r.reason})` : "");

export function Request(ctx: Ctx) {
  const question = ctx.visit > 1 ? (ctx.previousReason ?? ctx.variables.question) : undefined;
  if (!question) return void ctx.form("details");
  ctx.form("details", {
    message: `Your manager sent the request back with a question: "${question}". Answer it by editing the request (previous: ${fmt(ctx.variables.request)}).`,
  });
}
export function Manager(ctx: Ctx) {
  ctx.form("decide", { message: `Review the purchase request ${fmt(ctx.variables.request)}: approve, reject, or send it back with a question.` });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", { message: `The manager approved ${fmt(ctx.variables.request)}, above 1000 EUR. Approve or reject?` });
}
export function Order(ctx: Ctx) {
  ctx.form("order", { message: `Order ${fmt(ctx.variables.request)} and record the order number.` });
}
