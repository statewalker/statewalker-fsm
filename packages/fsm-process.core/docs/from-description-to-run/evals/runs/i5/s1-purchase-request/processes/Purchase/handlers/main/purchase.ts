type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
};

const describe = (r: any) =>
  r ? `${r.item} — ${r.amountEur} EUR. Why: ${r.reason}` : "(no request)";

export function Request(ctx: Ctx) {
  const q = ctx.previousReason;
  ctx.form("request", {
    default: ctx.variables.request,
    message: q
      ? `Your manager asks: ${q} Answer by editing the request.`
      : "What do you want to buy, why, and how much does it cost (euros)?",
  });
}
export function Manager(ctx: Ctx) {
  ctx.form("review", {
    message: `Approve, reject, or send back with a question: ${describe(ctx.variables.request)}`,
  });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", {
    message: `Approve this purchase above 1000 euros (manager approved)? ${describe(ctx.variables.request)}`,
  });
}
export function Order(ctx: Ctx) {
  ctx.form("order", {
    message: `Order and record the order number: ${describe(ctx.variables.request)}`,
  });
}
