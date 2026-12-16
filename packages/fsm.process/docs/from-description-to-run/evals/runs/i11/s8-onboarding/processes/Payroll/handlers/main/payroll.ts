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

export function AskContract(ctx: Ctx) {
  ctx.form("contract", { message: `Payroll needs the signed contract file of ${ctx.variables.name}. Give its path or link.` });
}
export function Register(ctx: Ctx) {
  ctx.form("register", { message: `Register the signed contract ${ctx.variables.contractFile} of ${ctx.variables.name}.` });
}
export async function PublishPayroll(ctx: Ctx) {
  await publish(ctx, "teams/payroll.json", { contractFile: ctx.variables.contractFile, registered: true });
}
