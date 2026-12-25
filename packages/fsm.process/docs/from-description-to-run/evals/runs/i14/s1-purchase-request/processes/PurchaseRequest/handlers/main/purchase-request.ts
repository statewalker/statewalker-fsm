type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function Request(ctx: Ctx) {
  const q = ctx.variables.question;
  ctx.form("request", {
    default: ctx.variables.request,
    message: q ? `The manager sent your request back with a question: ${q} Answer it by editing the request.` : undefined,
  });
}
export function Manager(ctx: Ctx) {
  ctx.form("managerReview", { message: ctx.variables.managerNote || undefined });
}
export function Finance(ctx: Ctx) {
  ctx.form("financeReview");
}
export function Order(ctx: Ctx) {
  ctx.form("order", { message: ctx.variables.orderNote || undefined });
}
