type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string }): unknown;
};

export function AskContract(ctx: Ctx) {
  ctx.form("contract", { message: `${ctx.variables.note ? `${ctx.variables.note} ` : ""}Payroll needs the signed contract file of ${ctx.variables.name}: attach it.` });
}

export function RegisterContract(ctx: Ctx) {
  ctx.form("register", { message: `Register the contract of ${ctx.variables.name} (${ctx.variables.contractFile}).` });
}

export async function PublishPayroll(ctx: Ctx) {
  const path = "teams/payroll.json";
  const { payrollStatus, contractFile } = ctx.variables;
  const text = JSON.stringify({ team: "payroll", status: payrollStatus === "confirmed" ? "confirmed" : "notConfirmed", contractFile });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
