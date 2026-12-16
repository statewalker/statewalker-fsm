// The Facilities process's handlers: the form, and the confirmation in the shared data (teams/facilities.json).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string }): unknown;
};

export function Prepare(ctx: Ctx) {
  ctx.form("facilities", { message: `Prepare the badge and the desk for ${ctx.variables.name}; give the badge id and the desk number.` });
}

export async function Confirm(ctx: Ctx) {
  const path = "teams/facilities.json";
  const f = ctx.variables.facilities ?? {};
  const text = JSON.stringify({ team: "facilities", badgeId: f.badgeId, deskNumber: f.deskNumber });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
