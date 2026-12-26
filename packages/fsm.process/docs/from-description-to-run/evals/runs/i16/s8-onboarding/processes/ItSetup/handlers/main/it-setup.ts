// ItSetup's handlers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function Order(ctx: Ctx) {
  const v = ctx.variables;
  const extra = ctx.previousReason || v.note;
  ctx.form("itOrder", { message: `Order a ${v.laptop} laptop for ${v.name} and create their email, chat and code hosting accounts; confirm with the asset tag, or report the model out of stock.${extra ? ` ${extra}` : ""}` });
}
export function AskManager(ctx: Ctx) {
  const other = ctx.variables.laptop === "mac" ? "linux" : "mac";
  ctx.form("stock", { message: `The ${ctx.variables.laptop} laptop for ${ctx.variables.name} is out of stock. Take the ${other} model, or wait (IT tries again the next working day)?` });
}
export async function RecordIt(ctx: Ctx) {
  const path = "confirmations/it.json";
  const text = JSON.stringify({ team: "it", ...ctx.variables.itConfirmation, laptop: ctx.variables.laptop });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.recordedAs = path;
}
