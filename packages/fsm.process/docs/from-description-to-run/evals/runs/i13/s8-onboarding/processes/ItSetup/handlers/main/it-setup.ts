// Handlers of ItSetup: IT's form, the manager's stock choice, the confirmation to the shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};
// The confirmation goes to the shared data, where the parent reads it (a child gives its parent only how it ended).
async function publish(ctx: Ctx, path: string, value: Record<string, unknown>) {
  const text = JSON.stringify(value);
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}

export function ItOrder(ctx: Ctx) {
  const model = ctx.variables.laptop === "mac" ? "Mac" : "Linux";
  const ask = `Order a ${model} laptop for ${ctx.variables.name} and create the email, chat and code hosting accounts. Confirm with the asset tag, or report the laptop out of stock.`;
  ctx.form("itOrder", { message: ctx.variables.note ? `${ctx.variables.note} ${ask}` : ask });
}

export function StockChoice(ctx: Ctx) {
  const model = ctx.variables.laptop === "mac" ? "Mac" : "Linux";
  ctx.form("stockChoice", { message: `The ${model} laptop for ${ctx.variables.name} is out of stock. Pick the other model, or wait: IT tries again the next working day.` });
}

export async function PublishIt(ctx: Ctx) {
  await publish(ctx, "confirmations/it.json", { assetTag: ctx.variables.assetTag, laptop: ctx.variables.laptop });
}
