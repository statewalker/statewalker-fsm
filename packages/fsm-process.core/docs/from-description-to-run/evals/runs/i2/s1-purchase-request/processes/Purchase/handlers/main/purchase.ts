// Purchase handlers: each person's step opens its form; the triggers read the answers.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(id: string, overrides?: { message?: string }): unknown;
};

export function Request(ctx: Ctx) {
  const question = ctx.previousReason ?? (ctx.visit > 1 ? ctx.variables.question : undefined);
  if (question) {
    const r = ctx.variables.request ?? {};
    ctx.form("details", {
      message: `Your manager sent the request back: "${question}". Answer by editing the request (now: ${r.item}, ${r.reason}, ${r.amount} euros).`,
    });
  } else {
    ctx.form("details");
  }
}

export function Manager(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  ctx.form("decide", { message: `Approve, reject, or send back with a question: ${r.item} — ${r.reason} — ${r.amount} euros.` });
}

export function Finance(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  ctx.form("finance", { message: `Finance: approve this purchase above 1000 euros? ${r.item} — ${r.reason} — ${r.amount} euros.` });
}

export function Order(ctx: Ctx) {
  const r = ctx.variables.request ?? {};
  ctx.form("order", { message: `Order ${r.item} (${r.amount} euros) and record the order number.` });
}
