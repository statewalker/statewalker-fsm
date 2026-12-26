// PurchaseRequest's handlers: each person's step opens its form. Set values only; write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
};

const describe = (r: any) => `"${r?.item}" for ${r?.amount} EUR. Why: ${r?.reason}`;

// Re-opened pre-filled; a send-back shows the manager's question, a re-ask its note, else the chart's message.
export function Request(ctx: Ctx) {
  const q = ctx.previousReason;
  ctx.form("request", {
    default: ctx.variables.request,
    message: q ? `Your manager asks: ${q} Answer by editing the request.` : ctx.variables.note || undefined,
  });
}
export function Manager(ctx: Ctx) {
  ctx.form("review", { message: `Approve, reject, or send back with a question: ${describe(ctx.variables.request)}` });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", { message: `The manager approved this purchase above ${ctx.variables.financeLimitEur ?? 1000} EUR. Approve or reject: ${describe(ctx.variables.request)}` });
}
export function Order(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  const ask = `Order "${r.item}" (${r.amount} EUR) and record its order number.`;
  ctx.form("order", { message: ctx.variables.note ? `${ctx.variables.note} ${ask}` : ask });
}
