// Talk's handlers: people's steps open their forms. Handlers run on every visit and after a reload:
// set values, never increment; write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string; // only from a trigger's facts.reason, only on a state visited before
  form(
    id: string,
    o?: {
      message?: string;
      default?: unknown;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
};

// Re-opened pre-filled; the message shows the send-back's reason, else the trigger's own note, else (undefined) the chart's.
export function Propose(ctx: Ctx) {
  ctx.form("abstract", {
    default: ctx.variables.proposal,
    message: ctx.previousReason || ctx.variables.note || undefined,
  });
}
// A form asking to judge earlier work shows that work (a path's `forms` check pins it).
export function Chair(ctx: Ctx) {
  const p = ctx.variables.proposal ?? {};
  ctx.form("review", {
    message: `Accept, decline, or send back with a question: "${p.title}" (${p.minutes} min). ${p.abstract}`,
  });
}
export function Committee(ctx: Ctx) {
  ctx.form("committee", {
    message: `Approve this long talk? "${ctx.variables.proposal?.title}" (${ctx.variables.proposal?.minutes} min)`,
  });
}
export function Confirm(ctx: Ctx) {
  ctx.form("confirm", { display: { kind: "file", path: "blurb.md", label: "Your blurb" } }); // paths without a leading /
}
export function Schedule(ctx: Ctx) {
  ctx.form("slot");
}
