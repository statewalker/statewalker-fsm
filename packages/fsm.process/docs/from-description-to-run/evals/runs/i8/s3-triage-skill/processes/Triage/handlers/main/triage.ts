// Handlers of the Triage process: the maintainer's forms.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
  show(key: string, content: string): void;
};

// The allowed moves (source: "State transitions"); anything else is unusual and flagged.
const USUAL: Record<string, string[]> = {
  unlabeled: ["needs-triage"],
  "needs-triage": ["needs-info", "ready-for-agent", "ready-for-human", "wontfix"],
  "needs-info": ["needs-triage"],
};

export function AskLabels(ctx: Ctx) {
  ctx.show("notice", "The label mapping should have been provided. If you have not, run /setup-matt-pocock-skills.");
  ctx.form("labels");
}

export function Pick(ctx: Ctx) {
  const note = ctx.variables.pickNote;
  ctx.form("pick", {
    message: note ? `${note} Which item do you want to triage?` : "Which item do you want to triage?",
    display: { kind: "file", path: "attention.md", label: "What needs attention" },
  });
}

export function AskConflict(ctx: Ctx) {
  const roles: string[] = ctx.variables.stateRoles ?? [];
  ctx.form("conflict", {
    message: `#${ctx.variables.item} carries conflicting state roles: ${roles.join(", ")}. Which state holds? (Decline to send it back to needs-triage.)`,
  });
}

export function Direction(ctx: Ctx) {
  ctx.form("direction", {
    message: `#${ctx.variables.item}: I recommend ${ctx.variables.recCategory} / ${ctx.variables.recState}. Choose the category and state (decline to leave it in needs-triage).`,
    default: { category: ctx.variables.recCategory, state: ctx.variables.recState, grill: ctx.variables.needsGrilling === true },
    display: { kind: "file", path: "recommendation.md", label: "Recommendation" },
  });
}

export function AskBrief(ctx: Ctx) {
  ctx.form("brief", { message: `Moving #${ctx.variables.item} to ready-for-agent without a grilling session. Do you want an agent brief written?` });
}

export function Confirm(ctx: Ctx) {
  const from: string = ctx.variables.currentState ?? "unlabeled";
  const to: string = ctx.variables.target;
  const unusual = !(USUAL[from] ?? []).includes(to);
  ctx.variables.unusual = unusual;
  const comment =
    to === "wontfix" ? "a close comment" : to === "ready-for-agent" && ctx.variables.wantBrief === true ? "an agent brief" : "no comment";
  const lines = [
    unusual ? `Unusual transition: ${from} → ${to} is not one of the usual moves. Proceed anyway?` : "",
    `About to: set the state role of #${ctx.variables.item} from ${from} to ${to} (other state roles removed), keep one category role, post ${comment}${to === "wontfix" ? ", and close it" : ""}.`,
  ].filter(Boolean);
  ctx.form("confirm", { message: lines.join(" "), default: { decision: "apply", category: ctx.variables.currentCategory || "bug" } });
}
