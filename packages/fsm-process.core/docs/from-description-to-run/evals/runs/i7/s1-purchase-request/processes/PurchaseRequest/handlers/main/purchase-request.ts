type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
};

type Req = { item?: string; reason?: string; amountEur?: number } | undefined;
const describe = (r: Req) =>
  r ? `"${r.item}" for ${r.amountEur} EUR. Why: ${r.reason}` : "(no request)";

export function Request(ctx: Ctx) {
  const question = ctx.previousReason;
  ctx.form("request", {
    default: ctx.variables.request,
    message: question
      ? `Your manager sent the request back with a question: ${question}\nEdit the request to answer it.`
      : undefined,
  });
}
export function Manager(ctx: Ctx) {
  const note = ctx.variables.managerNote;
  ctx.form("review", {
    message: `${note ? `${note}\n` : ""}Review the request: ${describe(ctx.variables.request)}\nApprove, reject, or send it back to the requester with a question.`,
  });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", {
    message: `The manager approved a request above 1000 EUR: ${describe(ctx.variables.request)}\nApprove or reject it for finance.`,
  });
}
export function Order(ctx: Ctx) {
  ctx.form("order", {
    message: `Order the approved request and record the order number: ${describe(ctx.variables.request)}`,
  });
}
