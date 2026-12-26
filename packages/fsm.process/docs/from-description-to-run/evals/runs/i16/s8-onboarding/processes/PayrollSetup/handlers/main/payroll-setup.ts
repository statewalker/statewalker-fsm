// PayrollSetup's handlers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string }): unknown;
};

export function AskContract(ctx: Ctx) {
  const extra = ctx.previousReason || ctx.variables.note;
  ctx.form("contract", { message: `Payroll needs the signed contract file for ${ctx.variables.name}; it is not attached. Where is it?${extra ? ` ${extra}` : ""}` });
}
export function Register(ctx: Ctx) {
  ctx.form("register", { message: `Register the contract of ${ctx.variables.name} from ${ctx.variables.contractFile}, then approve to confirm.` });
}
export async function RecordPayroll(ctx: Ctx) {
  const path = "confirmations/payroll.json";
  const text = JSON.stringify({ team: "payroll", registered: true, contractFile: ctx.variables.contractFile });
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.recordedAs = path;
}
