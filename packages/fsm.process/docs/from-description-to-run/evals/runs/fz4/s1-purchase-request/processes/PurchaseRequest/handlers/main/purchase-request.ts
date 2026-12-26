// PurchaseRequest's handlers: the forms that show the run's data. Handlers run on every visit and after a reload:
// they only open the form; the events tables of the chart read the answers.
type Request = { item?: string; reason?: string; amountEur?: number };
type Ctx = {
  variables: Record<string, any>;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

// The parts a message has, one paragraph each: an empty note or a question not asked yet is left out.
const message = (...parts: (string | undefined)[]) => parts.filter(Boolean).join("\n\n");

function summary(request: Request = {}) {
  return `What to buy: ${request.item}\n\nWhy: ${request.reason}\n\nCost: ${request.amountEur} euros`;
}

export async function ManagerReview(ctx: Ctx) {
  const { request, managerQuestion, note } = ctx.variables;
  ctx.form("review", {
    message: message(
      note,
      "Approve this purchase request, reject it, or send it back with a question.",
      summary(request),
      managerQuestion && `Your earlier question, which the requester answered by editing the request: ${managerQuestion}`,
    ),
  });
}

export async function EditRequest(ctx: Ctx) {
  const { request, managerQuestion, note } = ctx.variables;
  ctx.form("request", {
    message: message(
      note,
      "The manager sent your request back with a question: answer it by editing the request.",
      `The manager's question: ${managerQuestion}`,
      summary(request),
    ),
    default: request,
  });
}

export async function FinanceReview(ctx: Ctx) {
  ctx.form("finance", {
    message: message("Approve this purchase request for finance? The manager approved it.", summary(ctx.variables.request)),
  });
}

export async function Order(ctx: Ctx) {
  const { request, note } = ctx.variables;
  ctx.form("order", {
    message: message(note, "Order this approved request and record its order number.", summary(request)),
  });
}
