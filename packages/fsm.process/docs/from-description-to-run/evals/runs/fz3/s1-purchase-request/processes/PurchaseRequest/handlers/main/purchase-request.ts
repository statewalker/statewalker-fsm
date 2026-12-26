// PurchaseRequest's handlers: each person's step opens its form, showing the work it judges or acts on.
// CheckAmount and Rejected only read variables: their triggers suffice.
type Purchase = { item: string; reason: string; amountEur: number };
type Ctx = {
  variables: { request?: Purchase; managerQuestion?: string; note?: string };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const describe = (p?: Purchase) => `"${p?.item}" for ${p?.amountEur} euros. Why: ${p?.reason}`;
// The note says what the last answer lacked; it is empty on a first ask.
const message = (...parts: (string | undefined)[]) => parts.filter(Boolean).join("\n\n");

export function FillRequest(ctx: Ctx) {
  ctx.form("request", {
    message: message(ctx.variables.note, "What do you want to buy, why, and how much does it cost in euros?"),
  });
}

export function ManagerReview(ctx: Ctx) {
  const { request, managerQuestion, note } = ctx.variables;
  ctx.form("review", {
    message: message(
      note,
      "Approve this purchase request, reject it, or send it back with a question.",
      describe(request),
      managerQuestion && `Edited in answer to your question: ${managerQuestion}`,
    ),
  });
}

export function AnswerQuestion(ctx: Ctx) {
  const { request, managerQuestion, note } = ctx.variables;
  ctx.form("edit", {
    message: message(
      note,
      "Your manager sent the request back with a question. Edit the request to answer it.",
      `Question: ${managerQuestion}`,
    ),
    default: request,
  });
}

export function FinanceReview(ctx: Ctx) {
  ctx.form("finance", {
    message: message("The manager approved this purchase request. Approve it for finance?", describe(ctx.variables.request)),
  });
}

export function Order(ctx: Ctx) {
  const { request, note } = ctx.variables;
  ctx.form("order", {
    message: message(note, "The request is approved. Place the order and record its number.", describe(request)),
  });
}
