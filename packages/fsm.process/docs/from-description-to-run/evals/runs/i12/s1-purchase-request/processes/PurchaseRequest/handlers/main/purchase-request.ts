type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const describe = (r: any) => (r ? `${r.item}, ${r.amount} euros. Why: ${r.reason}` : "");

export function Request(ctx: Ctx) {
  const q = ctx.previousReason;
  ctx.form("request", {
    default: ctx.variables.request,
    message: q ? `The manager sent the request back with a question: "${q}" Answer it by editing the request.` : undefined,
  });
}
export function Manager(ctx: Ctx) {
  const note = ctx.variables.note ? `${ctx.variables.note} ` : "";
  ctx.form("review", {
    message: `${note}Request: ${describe(ctx.variables.request)}. Approve it, reject it, or send it back to the requester with a question.`,
  });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", {
    message: `The manager approved this purchase above 1000 euros: ${describe(ctx.variables.request)}. Approve or reject it.`,
  });
}
export function Order(ctx: Ctx) {
  ctx.form("order", { message: `Order the approved request (${describe(ctx.variables.request)}) and record the order number.` });
}
