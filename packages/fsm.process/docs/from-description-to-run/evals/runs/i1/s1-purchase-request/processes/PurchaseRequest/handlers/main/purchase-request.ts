type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, overrides?: { message?: string }): unknown;
};

const describe = (r: { item?: string; reason?: string; amount?: number } | undefined) =>
  r ? `${r.item} — ${r.amount} EUR — ${r.reason}` : "(no request)";

export function Fill(ctx: Ctx) {
  ctx.form("request");
}

export function ManagerReview(ctx: Ctx) {
  const answer = ctx.variables.answer ? ` Requester's answer: ${ctx.variables.answer}` : "";
  ctx.form("review", { message: `Review: ${describe(ctx.variables.request)}.${answer}` });
}

export function Revise(ctx: Ctx) {
  const question = ctx.previousReason ?? ctx.variables.question ?? "";
  ctx.form("revision", { message: `Your manager asks: ${question}. Answer and edit: ${describe(ctx.variables.request)}.` });
}

export function FinanceReview(ctx: Ctx) {
  ctx.form("finance", { message: `Finance approval (above 1000 EUR): ${describe(ctx.variables.request)}.` });
}

export function Order(ctx: Ctx) {
  ctx.form("order", { message: `Order: ${describe(ctx.variables.request)}. Record the order number.` });
}
