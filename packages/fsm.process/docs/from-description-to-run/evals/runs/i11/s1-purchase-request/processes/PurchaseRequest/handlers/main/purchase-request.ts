type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};
type Req = { item?: string; reason?: string; amountEur?: number };
const describe = (r: Req | undefined) =>
  r ? `Request: ${r.item} — why: ${r.reason} — cost: ${r.amountEur} EUR.` : "";
const lines = (...parts: (string | undefined)[]) => parts.filter((p) => p && p.trim()).join("\n\n");

export function Request(ctx: Ctx) {
  const question = ctx.variables.question || ctx.previousReason;
  ctx.form("request", {
    default: ctx.variables.request,
    message: lines(
      ctx.variables.requestNote,
      question ? `Your manager asks: ${question} — answer by editing the request.` : undefined,
      "What do you want to buy for work, why, and how much does it cost (in euros)?",
    ),
  });
}
export function Manager(ctx: Ctx) {
  ctx.form("review", {
    message: lines(
      ctx.variables.managerNote,
      describe(ctx.variables.request),
      "Manager: approve, reject, or send the request back to the requester with a question.",
    ),
  });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", {
    message: lines(describe(ctx.variables.request), "Finance: approve or reject this request above 1000 euros."),
  });
}
export function Order(ctx: Ctx) {
  ctx.form("order", {
    message: lines(
      ctx.variables.orderNote,
      describe(ctx.variables.request),
      "Purchaser: order the approved item and record the order number.",
    ),
  });
}
