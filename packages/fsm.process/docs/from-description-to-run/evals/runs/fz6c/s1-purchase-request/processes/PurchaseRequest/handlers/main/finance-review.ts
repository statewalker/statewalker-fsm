type Ctx = {
  variables: Record<string, any>;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export async function FinanceReview(ctx: Ctx) {
  const { item, reason, amountEur } = ctx.variables;
  ctx.form("financeReview", { message: `Approve the request to buy ${item} for ${amountEur} euros? Reason: ${reason}.` });
}
