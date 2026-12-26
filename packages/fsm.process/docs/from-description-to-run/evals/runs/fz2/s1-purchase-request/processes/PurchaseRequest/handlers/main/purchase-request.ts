// PurchaseRequest's handlers: each person's step opens its form, showing the request it is about.
// CheckAmount and Rejected have none: their triggers read variables.
type Purchase = { item: string; reason: string; amount: number };
type Ctx = {
  variables: {
    request?: Purchase;
    managerDecision?: string;
    managerQuestion?: string;
    financeDecision?: string;
  };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const summary = (r?: Purchase) => `"${r?.item}" for ${r?.amount} euros. Why: ${r?.reason}`;

export function FillIn(ctx: Ctx) {
  ctx.form("request");
}

// On a later round the manager also sees the question the edited request answers.
export function ManagerReview(ctx: Ctx) {
  const { request, managerQuestion } = ctx.variables;
  const earlier = managerQuestion ? `\nEdited to answer your question: ${managerQuestion}` : "";
  ctx.form("review", {
    message: `Approve this purchase request, reject it, or send it back with a question to the requester.\n${summary(request)}${earlier}`,
  });
}

// Pre-filled with the request, so the requester edits rather than starts again.
export function AnswerQuestion(ctx: Ctx) {
  const { request, managerQuestion } = ctx.variables;
  ctx.form("edit", {
    message: `Your manager sent the request back with a question. Answer it by editing the request.\nQuestion: ${managerQuestion}`,
    default: request,
  });
}

export function FinanceReview(ctx: Ctx) {
  const { request, managerDecision } = ctx.variables;
  ctx.form("finance", {
    message: `Approve this purchase request, whose amount is above the limit?\n${summary(request)}\nManager's decision: ${managerDecision}`,
  });
}

export function Order(ctx: Ctx) {
  const { request, managerDecision, financeDecision } = ctx.variables;
  const finance = financeDecision ? `, finance team's decision: ${financeDecision}` : "";
  ctx.form("order", {
    message: `Order this approved request and record the order number.\n${summary(request)}\nManager's decision: ${managerDecision}${finance}`,
  });
}
