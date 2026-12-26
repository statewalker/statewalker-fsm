type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};
// The note of triggers/manager-review.ts. A reason goes to every state visited before, so another state's is not shown here.
const NO_QUESTION = "Check: write the question for the requester.";

export async function ManagerReview(ctx: Ctx) {
  const { item, reason, amountEur } = ctx.variables;
  const message = `Review the request to buy ${item} for ${amountEur} euros. Reason: ${reason}. A request sent back needs a question.`;
  ctx.form("managerReview", { message: ctx.previousReason === NO_QUESTION ? `${NO_QUESTION} ${message}` : message });
}
