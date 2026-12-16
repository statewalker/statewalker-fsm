type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
};
type Req = { item?: string; reason?: string; amount?: number };
const summary = (r: Req | undefined) => (r ? `Request: ${r.item}, ${r.amount} EUR. Why: ${r.reason}` : "");

// The previous reason here is the manager's question (a send-back) or why the last answer was unusable.
export function Request(ctx: Ctx) {
  const message = ctx.previousReason
    ? `Edit the request to answer: ${ctx.previousReason}`
    : "What do you want to buy for work, why, and how much does it cost (in euros)?";
  ctx.form("request", { default: ctx.variables.request, message });
}
export function Manager(ctx: Ctx) {
  const note = ctx.variables.managerNote ? `${ctx.variables.managerNote}\n` : "";
  ctx.form("review", { message: `${note}${summary(ctx.variables.request)}\nApprove, reject, or send back with a question.` });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", { message: `${summary(ctx.variables.request)}\nThe manager approved. Approve this purchase above 1000 euros?` });
}
export function Order(ctx: Ctx) {
  const note = ctx.variables.orderNote ? `${ctx.variables.orderNote}\n` : "";
  ctx.form("order", { message: `${note}${summary(ctx.variables.request)}\nOrder it and record the order number.` });
}
