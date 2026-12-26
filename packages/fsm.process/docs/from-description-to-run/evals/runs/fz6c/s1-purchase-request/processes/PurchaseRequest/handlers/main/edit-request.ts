type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};
// The note of triggers/edit-request.ts. A reason goes to every state visited before, so another state's is not shown here.
const UNCHANGED = "Check: change the item, the reason or the amount, and leave no text blank.";

export async function EditRequest(ctx: Ctx) {
  const { item, reason, amountEur, managerQuestion } = ctx.variables;
  const message = `The manager asks: ${managerQuestion} Answer by changing the request.`;
  ctx.form("editRequest", {
    message: ctx.previousReason === UNCHANGED ? `${UNCHANGED} ${message}` : message,
    default: { item, reason, amountEur },
  });
}
