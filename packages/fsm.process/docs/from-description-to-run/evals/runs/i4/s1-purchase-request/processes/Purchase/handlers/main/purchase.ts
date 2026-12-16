// Purchase handlers: each people's step opens its form; nothing waits here.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const NO_QUESTION = "Sending back needs a question";
const fmt = (r: any) => (r ? `${r.item} (${r.amount} EUR): ${r.reason}` : "");

export function Request(ctx: Ctx) {
  const question = ctx.variables.question;
  if (ctx.variables.request && question) {
    ctx.form("details", {
      message: `Your manager sent the request back with a question: "${question}". Answer it by editing the request.`,
      default: ctx.variables.request,
    });
  } else ctx.form("details");
}

export function Manager(ctx: Ctx) {
  const intro = `Review: ${fmt(ctx.variables.request)}. Approve, reject, or send it back with a question.`;
  // Only the manager's own unusable answer comes back here with a reason worth repeating.
  const again = ctx.previousReason && ctx.previousReason.startsWith(NO_QUESTION);
  ctx.form("decide", { message: again ? `${ctx.previousReason} ${intro}` : intro });
}

export function Finance(ctx: Ctx) {
  ctx.form("finance", { message: `Finance: approve or reject ${fmt(ctx.variables.request)} (above 1000 EUR).` });
}

export function Order(ctx: Ctx) {
  ctx.form("order", { message: `Order ${fmt(ctx.variables.request)} and record the order number.` });
}
