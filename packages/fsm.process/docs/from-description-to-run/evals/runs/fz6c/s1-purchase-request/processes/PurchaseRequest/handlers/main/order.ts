type Ctx = {
  variables: Record<string, any>;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export async function Order(ctx: Ctx) {
  const { item, amountEur } = ctx.variables;
  ctx.form("order", { message: `Order ${item} for ${amountEur} euros, then give the order number.` });
}
