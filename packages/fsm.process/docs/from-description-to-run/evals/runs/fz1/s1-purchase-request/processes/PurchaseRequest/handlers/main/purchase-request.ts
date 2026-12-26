// PurchaseRequest's handlers: each person's step opens its form, showing the request it acts on.
// They run on every visit and after a reload, and change nothing.
type Purchase = { item: string; why: string; amountEuros: number };
type Ctx = {
  variables: { request?: Purchase; managerQuestion?: string; financeDecision?: string };
  previousReason?: string;
  enteredReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const shown = (r?: Purchase) =>
  `What: ${r?.item || "(not stated)"}. Why: ${r?.why || "(not stated)"}. Cost: ${r?.amountEuros} euros.`;

export function FillInRequest(ctx: Ctx) {
  ctx.form("request");
}

/** After a send-back, the question asked is shown beside the edited request. */
export function ManagerReview(ctx: Ctx) {
  const { request, managerQuestion } = ctx.variables;
  const note = ctx.previousReason || ctx.enteredReason; // only from the trigger's check of the request
  ctx.form("review", {
    message: [
      "Approve the request, reject it, or send it back with a question.",
      shown(request),
      managerQuestion ? `Edited to answer your question: "${managerQuestion}"` : "",
      note ?? "",
    ]
      .filter(Boolean)
      .join("\n\n"),
  });
}

/** Opens pre-filled with the request sent back. */
export function AnswerQuestion(ctx: Ctx) {
  const { request, managerQuestion } = ctx.variables;
  ctx.form("edit", {
    message: `Answer the manager's question by editing your request: "${managerQuestion}"`,
    ...(request ? { default: request } : {}),
  });
}

export function FinanceReview(ctx: Ctx) {
  ctx.form("finance", { message: `Approve this purchase request? The manager approved it.\n\n${shown(ctx.variables.request)}` });
}

export function OrderRequest(ctx: Ctx) {
  const by = ctx.variables.financeDecision === "approved" ? "the manager and finance" : "the manager";
  ctx.form("order", {
    message: `Order the request, approved by ${by}, and record the order number.\n\n${shown(ctx.variables.request)}`,
  });
}
