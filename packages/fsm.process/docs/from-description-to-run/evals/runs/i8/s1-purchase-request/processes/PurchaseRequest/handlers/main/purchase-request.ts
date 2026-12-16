type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const summary = (r: any) =>
  r ? `Request: ${r.item ?? "?"}, ${r.amountEur ?? "?"} EUR. Why: ${r.reason ?? "?"}` : "";

export function Request(ctx: Ctx) {
  const lines = ["What do you want to buy for work, why, and how much does it cost (in euros)?"];
  if (ctx.variables.question)
    lines.push(`Your manager sent the request back with a question: ${ctx.variables.question}. Answer it by editing the request.`);
  if (ctx.variables.note) lines.push(ctx.variables.note);
  ctx.form("request", { default: ctx.variables.request, message: lines.join("\n") });
}
export function Manager(ctx: Ctx) {
  const lines = [
    "Approve, reject, or send this purchase request back to the requester with a question.",
    summary(ctx.variables.request),
  ];
  if (ctx.variables.managerNote) lines.push(ctx.variables.managerNote);
  ctx.form("managerReview", { message: lines.join("\n") });
}
export function Finance(ctx: Ctx) {
  ctx.form("financeReview", {
    message: `The manager approved this purchase request above 1000 euros. Approve or reject it.\n${summary(ctx.variables.request)}`,
  });
}
export function Order(ctx: Ctx) {
  const lines = ["Order the approved item and record the order number.", summary(ctx.variables.request)];
  if (ctx.variables.orderNote) lines.push(ctx.variables.orderNote);
  ctx.form("order", { message: lines.join("\n") });
}
