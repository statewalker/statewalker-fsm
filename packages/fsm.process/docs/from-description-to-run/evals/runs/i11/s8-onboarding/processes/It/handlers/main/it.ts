type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};
async function publish(ctx: Ctx, path: string, value: Record<string, unknown>) {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}

export function Setup(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("setup", {
    message: `${v.note ? `${v.note} ` : ""}Order a ${v.laptop} laptop for ${v.name} and create the email, chat and code-hosting accounts; confirm with the asset tag, or report the laptop out of stock.`,
  });
}
export function StockChoice(ctx: Ctx) {
  const v = ctx.variables;
  const other = v.laptop === "mac" ? "linux" : "mac";
  ctx.form("stock", {
    message: `The ${v.laptop} laptop for ${v.name} is out of stock. Pick the other model (${other}), or wait: IT tries again the next working day.`,
  });
}
export async function PublishIt(ctx: Ctx) {
  await publish(ctx, "teams/it.json", { assetTag: ctx.variables.assetTag, laptop: ctx.variables.laptop });
}
