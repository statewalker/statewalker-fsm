// Handlers of FacilitiesSetup.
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

export function BadgeDesk(ctx: Ctx) {
  ctx.form("badgeDesk", { message: `Prepare the badge and the desk for ${ctx.variables.name}, then confirm with the desk number.` });
}

export async function PublishFacilities(ctx: Ctx) {
  await publish(ctx, "confirmations/facilities.json", { deskNumber: ctx.variables.deskNumber });
}
