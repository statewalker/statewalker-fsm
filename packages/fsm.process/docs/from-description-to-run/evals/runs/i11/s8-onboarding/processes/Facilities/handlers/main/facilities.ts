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

export function Desk(ctx: Ctx) {
  const v = ctx.variables;
  ctx.form("desk", {
    message: `${v.note ? `${v.note} ` : ""}Prepare the badge and a desk for ${v.name} (${v.team} team); once both are ready, confirm with the desk number.`,
  });
}
export async function PublishFacilities(ctx: Ctx) {
  await publish(ctx, "teams/facilities.json", { deskNumber: ctx.variables.deskNumber });
}
