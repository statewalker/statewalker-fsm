// PurchaseRequest's handlers: each person's step opens its form. Set values, never increment; write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
};

const describe = (r: any) => `"${r?.item}" for ${r?.amountEur} EUR. Why: ${r?.reason}`;

// Re-opened pre-filled after a send-back, showing the manager's question; else the trigger's note; else the chart's message.
export function Request(ctx: Ctx) {
  const q = ctx.previousReason;
  ctx.form("request", {
    default: ctx.variables.request,
    message: q ? `Your manager asks: ${q} Answer by editing the request.` : ctx.variables.requestNote || undefined,
  });
}
export function ManagerReview(ctx: Ctx) {
  ctx.form("review", { message: `Approve, reject, or send back with a question: ${describe(ctx.variables.request)}` });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", { message: `The manager approved; approve this request above 1000 EUR? ${describe(ctx.variables.request)}` });
}
export function Order(ctx: Ctx) {
  const note = ctx.variables.orderNote;
  ctx.form("order", { message: `${note ? note + " " : ""}Order the approved request and record its order number: ${describe(ctx.variables.request)}` });
}
