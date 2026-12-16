// Handlers of PayrollSetup.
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

export function AskContract(ctx: Ctx) {
  ctx.form("askContract", { message: `Payroll needs the signed contract file for ${ctx.variables.name}; it was not attached to the request.` });
}

export function Register(ctx: Ctx) {
  ctx.form("register", { message: `Register the contract ${ctx.variables.contract} of ${ctx.variables.name} in payroll, then confirm.` });
}

export async function PublishPayroll(ctx: Ctx) {
  await publish(ctx, "confirmations/payroll.json", { contract: ctx.variables.contract });
}
