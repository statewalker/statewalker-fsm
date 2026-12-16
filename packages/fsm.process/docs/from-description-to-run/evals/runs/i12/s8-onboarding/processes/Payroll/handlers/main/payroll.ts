// The Payroll process's handlers: People Ops is asked for the contract, Payroll registers it, and
// the confirmation goes to the shared data (teams/payroll.json).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string }): unknown;
};

export function AskContract(ctx: Ctx) {
  ctx.form("contract", { message: `Payroll needs the signed contract file of ${ctx.variables.name}: it was not attached to the request.` });
}

export function Register(ctx: Ctx) {
  ctx.form("register", { message: `Register the contract of ${ctx.variables.name} (${ctx.variables.contractFile}); give the payroll reference.` });
}

export async function Confirm(ctx: Ctx) {
  const path = "teams/payroll.json";
  const text = JSON.stringify({ team: "payroll", payrollRef: ctx.variables.payrollRef, contractFile: ctx.variables.contractFile });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
