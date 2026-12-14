// Handlers of the Triage process: people's steps open their form; the two recording leaves write
// their variable. Idempotent: they set values, never increment.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

export function Ask(ctx: Ctx) { ctx.form("request"); }
export function Pick(ctx: Ctx) { ctx.form("pick", { display: { kind: "file", path: "attention.md", label: "Needs attention" } }); }
export function ResolveConflict(ctx: Ctx) { ctx.form("conflict"); }
export function Direct(ctx: Ctx) { ctx.form("direction", { display: { kind: "file", path: "recommendation.md", label: "Recommendation" } }); }
export function GrillAnswer(ctx: Ctx) { ctx.form("answers", { display: { kind: "file", path: "grill.md", label: "This round" } }); }
export function ConfirmMove(ctx: Ctx) {
  const move = ctx.variables.move ?? {};
  ctx.form("move", { message: `Moving from ${move.from} to ${move.to} looks unusual. Proceed?` });
}
export function AwaitReply(ctx: Ctx) { ctx.form("reply", { display: { kind: "file", path: "comment.md", label: "Triage notes" } }); }
export function ConfirmOverride(ctx: Ctx) {
  const intent = ctx.variables.intent ?? {};
  const close = intent.target === "wontfix" ? " and close it" : "";
  ctx.form("override", { message: `About to move ${intent.item} to ${intent.target}${close}. Go?` });
}
export function OfferBrief(ctx: Ctx) { ctx.form("brief"); }
export function Stopped(ctx: Ctx) { ctx.variables.stopReason = ctx.previousReason ?? "The maintainer said no."; }
export function Overridden(ctx: Ctx) { ctx.variables.result = { ...(ctx.variables.applied ?? {}), brief: false }; }
