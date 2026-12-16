// The It process's handlers: the forms (IT's order, the manager's choice, the accounts) and the
// confirmation written to the shared data for the parent (teams/it.json).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function Order(ctx: Ctx) {
  const { name, laptop, orderNote } = ctx.variables;
  ctx.form("order", { message: `Order a ${laptop} laptop for ${name} and give its asset tag, or report it out of stock.${orderNote ? ` ${orderNote}` : ""}` });
}

export function AskManager(ctx: Ctx) {
  const { name, laptop } = ctx.variables;
  const other = laptop === "mac" ? "linux" : "mac";
  ctx.form("laptop", { message: `The ${laptop} laptop for ${name} is out of stock: take the ${other} model, or wait (IT tries again the next working day)?` });
}

export function Accounts(ctx: Ctx) {
  ctx.form("accounts", { message: `Create the email, chat and code hosting accounts for ${ctx.variables.name}.` });
}

export async function Confirm(ctx: Ctx) {
  const path = "teams/it.json";
  const text = JSON.stringify({ team: "it", assetTag: ctx.variables.assetTag, laptop: ctx.variables.laptop, accounts: ctx.variables.accounts });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
