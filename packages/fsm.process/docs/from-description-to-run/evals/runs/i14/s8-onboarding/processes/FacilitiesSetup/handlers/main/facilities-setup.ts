type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string }): unknown;
};

export function PrepareDesk(ctx: Ctx) {
  const { name, team, note } = ctx.variables;
  ctx.form("desk", { message: `${note ? `${note} ` : ""}Prepare the badge and a desk for ${name} (${team} team), then confirm with the desk number.` });
}

export async function PublishFacilities(ctx: Ctx) {
  const path = "teams/facilities.json";
  const { facilitiesStatus, deskNumber } = ctx.variables;
  const text = JSON.stringify({ team: "facilities", status: facilitiesStatus === "confirmed" ? "confirmed" : "notConfirmed", deskNumber });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
