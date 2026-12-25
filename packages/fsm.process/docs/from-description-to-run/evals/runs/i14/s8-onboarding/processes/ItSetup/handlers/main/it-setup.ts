type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string }): unknown;
};
const model = (l: string) => (l === "mac" ? "Mac" : "Linux");

export function OrderLaptop(ctx: Ctx) {
  const { name, laptop, note } = ctx.variables;
  ctx.form("order", {
    message: `${note ? `${note} ` : ""}Order a ${model(laptop)} laptop for ${name} and create the email, chat and code-hosting accounts; confirm with the asset tag, or report the model out of stock.`,
  });
}

export function PickLaptop(ctx: Ctx) {
  const l = ctx.variables.laptop;
  ctx.form("pick", {
    message: `The ${model(l)} laptop is out of stock: take the ${model(l === "mac" ? "linux" : "mac")} instead, or wait for IT to try again the next working day.`,
  });
}

export async function PublishIt(ctx: Ctx) {
  const path = "teams/it.json";
  const { itStatus, assetTag, laptop } = ctx.variables;
  const text = JSON.stringify({ team: "it", status: itStatus === "confirmed" ? "confirmed" : "notConfirmed", assetTag, laptop });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
