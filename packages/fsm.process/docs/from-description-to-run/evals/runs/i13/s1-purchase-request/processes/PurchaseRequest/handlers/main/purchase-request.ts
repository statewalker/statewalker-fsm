type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
};

const summary = (r: any) =>
  r ? `Request: ${r.item} for ${r.amountEur} EUR. Why: ${r.reason}.` : "";

export function Request(ctx: Ctx) {
  ctx.form("request", {
    default: ctx.variables.request,
    message: ctx.previousReason
      ? `Your manager sent the request back with a question: "${ctx.previousReason}". Answer it by editing the request.`
      : undefined,
  });
}
export function Manager(ctx: Ctx) {
  const v = ctx.variables;
  const parts = [
    v.note || "",
    "Approve this purchase request, reject it, or send it back to the requester with a question.",
    summary(v.request),
    v.question ? `Your earlier question: "${v.question}".` : "",
  ];
  ctx.form("review", { message: parts.filter(Boolean).join(" ") });
}
export function Finance(ctx: Ctx) {
  ctx.form("finance", {
    message: `Approve this purchase request above the finance threshold? ${summary(ctx.variables.request)}`,
  });
}
export function Order(ctx: Ctx) {
  ctx.form("order", {
    message: `Order the approved request and record the order number. ${summary(ctx.variables.request)}`,
  });
}
