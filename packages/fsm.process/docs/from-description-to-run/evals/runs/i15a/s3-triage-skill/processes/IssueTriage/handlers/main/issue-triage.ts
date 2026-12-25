type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  form(
    id: string,
    overrides?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
  show(key: string, content: string): void;
};

const SETTLED = ["ready-for-agent", "ready-for-human", "wontfix"];
const STATE_ROLES = ["needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"];

export function AskLabels(ctx: Ctx) {
  const {
    labelBug,
    labelEnhancement,
    labelNeedsTriage,
    labelNeedsInfo,
    labelReadyForAgent,
    labelReadyForHuman,
    labelWontfix,
  } = ctx.variables;
  ctx.show(
    "notice",
    "The mapping from triage roles to your tracker's label strings was not provided. Run /setup-matt-pocock-skills to set it up, or give the strings in the form.",
  );
  const given: Record<string, unknown> = {
    bug: labelBug,
    enhancement: labelEnhancement,
    "needs-triage": labelNeedsTriage,
    "needs-info": labelNeedsInfo,
    "ready-for-agent": labelReadyForAgent,
    "ready-for-human": labelReadyForHuman,
    wontfix: labelWontfix,
  };
  const defaults = Object.fromEntries(Object.entries(given).filter(([, v]) => typeof v === "string" && v));
  ctx.form("labels", { default: defaults });
}

export function Pick(ctx: Ctx) {
  const note = ctx.variables.pickNote;
  ctx.form("pick", {
    message: note ? `${note} Which item do you want to triage?` : undefined,
    display: { kind: "file", path: "attention.md", label: "What needs your attention" },
  });
}

export function AskRoles(ctx: Ctx) {
  const { itemNo, labelList, conflicting } = ctx.variables;
  ctx.form("roles", {
    message: `#${itemNo} carries conflicting state roles (${(conflicting ?? []).join(", ")}; labels: ${(labelList ?? []).join(", ")}). Which one holds? Nothing else is done until you say.`,
  });
}

export function Direction(ctx: Ctx) {
  const { recommendedCategory, recommendedState, targetCategory, targetState } = ctx.variables;
  ctx.form("direction", {
    message: ctx.previousReason
      ? `The move was not confirmed: ${ctx.previousReason}. Which category and state should the item take?`
      : undefined,
    default: { category: targetCategory ?? recommendedCategory, state: targetState ?? recommendedState },
    display: { kind: "file", path: "assessment.md", label: "Assessment and recommendation" },
  });
}

export function ApproveMove(ctx: Ctx) {
  const { itemNo, currentState, targetState } = ctx.variables;
  ctx.form("approveMove", {
    message: `Moving #${itemNo} from ${currentState} to ${targetState} looks unusual: it leaves a settled state. Proceed?`,
  });
}

export function Reconsider(ctx: Ctx) {
  const { targetState } = ctx.variables;
  ctx.form("reconsider", {
    message: `The verification found too little detail to confirm the claim, a strong needs-info signal. You chose ${targetState}: switch to needs-info?`,
    display: { kind: "file", path: "verify.md", label: "What the verification found" },
  });
}

export function Confirm(ctx: Ctx) {
  const { itemNo, target, currentState, currentCategory, labelList, labels } = ctx.variables;
  const map: Record<string, string> = labels ?? {};
  const stateLabels = STATE_ROLES.map((s) => map[s]);
  const remove = ((labelList ?? []) as string[]).filter((l) => stateLabels.includes(l) && l !== map[target]);
  const parts = [
    `Override on #${itemNo}: remove ${remove.length ? remove.join(", ") : "no state label"}, add ${map[target]}`,
    target === "wontfix" ? ", and close the item" : "",
    ". No comment is posted unless you ask for an agent brief.",
    SETTLED.includes(currentState) && currentState !== target
      ? ` This move looks unusual: #${itemNo} is ${currentState}, a settled state. Confirm it is what you want.`
      : "",
    target === "ready-for-agent" ? " No grilling session ran: do you want an agent brief written (brief)?" : "",
    currentCategory === "none" ? " The item has no category role: choose one." : "",
  ];
  ctx.form("confirm", {
    message: parts.join(""),
    default: {
      decision: "apply",
      ...(currentCategory && currentCategory !== "none" ? { category: currentCategory } : {}),
      ...(target === "ready-for-agent" ? { brief: false } : {}),
    },
  });
}
