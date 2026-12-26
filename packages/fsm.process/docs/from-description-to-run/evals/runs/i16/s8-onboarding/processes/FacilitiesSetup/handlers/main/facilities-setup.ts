// FacilitiesSetup's handlers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string }): unknown;
};

export function Prepare(ctx: Ctx) {
  const extra = ctx.previousReason || ctx.variables.note;
  ctx.form("facilities", { message: `Prepare the badge and the desk for ${ctx.variables.name} (${ctx.variables.team}), then give the desk number.${extra ? ` ${extra}` : ""}` });
}
export async function RecordDesk(ctx: Ctx) {
  const path = "confirmations/facilities.json";
  const text = JSON.stringify({ team: "facilities", deskNumber: ctx.variables.deskNumber, badge: "prepared" });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.recordedAs = path;
}
