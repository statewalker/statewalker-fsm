// Facilities' handlers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function Prepare(ctx: Ctx) {
  const note = ctx.variables.note ? ` ${ctx.variables.note}` : "";
  ctx.form("prepare", { message: `Prepare the badge and the desk for ${ctx.variables.name}, then confirm with the desk number.${note}` });
}

export async function Publish(ctx: Ctx) {
  const path = "teams/facilities.json";
  const text = JSON.stringify(ctx.variables.facilitiesResult);
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
