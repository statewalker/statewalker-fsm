// The PurchaseRequest process's handlers: each person's state opens its form, with the request
// and any question shown in the message. The triggers (triggers/) read the answers.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

type Req = { item?: string; reason?: string; amountEur?: number } | undefined;
const summary = (r: Req) => (r ? `Request: ${r.item} (${r.amountEur} EUR). Why: ${r.reason}` : "");
const lines = (...xs: (string | undefined)[]) => xs.filter((x) => x && x.trim()).join("\n\n");

export function Request(ctx: Ctx) {
  const q = ctx.variables.question;
  ctx.form("request", {
    default: ctx.variables.request,
    message: lines(
      "What do you want to buy for work, why, and how much does it cost (in euros)?",
      q ? `Your manager sent the request back with a question; answer it by editing the request: ${q}` : "",
      ctx.variables.note,
    ),
  });
}

export function Manager(ctx: Ctx) {
  ctx.form("review", {
    message: lines(
      "Approve, reject, or send the request back with a question.",
      summary(ctx.variables.request),
      ctx.variables.reviewNote,
    ),
  });
}

export function Finance(ctx: Ctx) {
  ctx.form("finance", {
    message: lines("Finance: approve or reject this request above 1000 euros. The manager approved it.", summary(ctx.variables.request)),
  });
}

export function Order(ctx: Ctx) {
  ctx.form("order", {
    message: lines("Order the approved request and record the order number.", summary(ctx.variables.request), ctx.variables.orderNote),
  });
}
