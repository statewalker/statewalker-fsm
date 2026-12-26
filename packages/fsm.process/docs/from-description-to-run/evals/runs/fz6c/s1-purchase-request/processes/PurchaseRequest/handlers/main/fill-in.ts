type Ctx = {
  variables: Record<string, any>;
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export async function FillIn(ctx: Ctx) {
  ctx.form("fillIn"); // the chart's message
}
