// Payroll's handlers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function AskContract(ctx: Ctx) {
  const note = ctx.variables.note ? ` ${ctx.variables.note}` : "";
  ctx.form("contract", { message: `Payroll needs the signed contract file for ${ctx.variables.name}: attach it.${note}` });
}

export function Register(ctx: Ctx) {
  ctx.form("register", { message: `Register the signed contract ${ctx.variables.contractFile} for ${ctx.variables.name} and confirm.` });
}

export async function Publish(ctx: Ctx) {
  const path = "teams/payroll.json";
  const text = JSON.stringify({ contractFile: ctx.variables.contractFile, registered: true });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
