// ItSetup's handlers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function Order(ctx: Ctx) {
  const note = ctx.variables.note ? ` ${ctx.variables.note}` : "";
  ctx.form("order", { message: `Order a ${ctx.variables.laptop} laptop for ${ctx.variables.name} and create the email, chat and code hosting accounts, then confirm with the asset tag (or report it out of stock).${note}` });
}

export function LaptopChoice(ctx: Ctx) {
  ctx.form("laptopChoice", { message: `The ${ctx.variables.laptop} laptop for ${ctx.variables.name} is out of stock. Pick the other model, or wait for IT to try again the next working day?` });
}

export async function Publish(ctx: Ctx) {
  const path = "teams/it.json";
  const text = JSON.stringify({ ...ctx.variables.itResult, laptop: ctx.variables.laptop });
  const old = await ctx.shared.read(path); // read first: an existing file is overwritten only with its current version
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
