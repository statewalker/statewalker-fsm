type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const describe = (r: any) =>
  r ? `${r.item} — ${r.amountEur} EUR. Why: ${r.reason}` : "(no request)";

export function Request(ctx: Ctx) {
  const question = ctx.previousReason;
  ctx.form("request", {
    default: ctx.variables.request,
    message: question
      ? `Your manager sent the request back with a question: ${question} Answer it by editing the request.`
      : undefined,
  });
}
export function Manager(ctx: Ctx) {
  const why = ctx.previousReason ? ` (${ctx.previousReason})` : "";
  ctx.form("review", {
    message: `Request: ${describe(ctx.variables.request)}. Approve, reject, or send it back with a question.${why}`,
  });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", {
    message: `The manager approved this request above 1000 EUR: ${describe(ctx.variables.request)}. Approve or reject it.`,
  });
}
export function Order(ctx: Ctx) {
  ctx.form("order", {
    message: `Approved: ${describe(ctx.variables.request)}. Order it and record the order number.`,
  });
}
