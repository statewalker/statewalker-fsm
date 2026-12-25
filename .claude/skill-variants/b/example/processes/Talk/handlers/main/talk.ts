type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
};
export function Propose(ctx: Ctx) {
  ctx.form("abstract", { default: ctx.variables.proposal, message: ctx.previousReason });
}
export function Chair(ctx: Ctx) {
  ctx.form("review");
}
export function Committee(ctx: Ctx) {
  ctx.form("committee");
}
export function Schedule(ctx: Ctx) {
  ctx.form("slot");
}
