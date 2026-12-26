// Triage's handlers: the maintainer's steps open their forms, showing the work they judge; ReferToEntry writes the final comment.
// Handlers run on every visit and after a reload: they set values and write only through ctx.
type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const word = (v: unknown): string => String(v ?? "").replace(/["'`\s]/g, "");
const list = (v: unknown): any[] => {
  if (Array.isArray(v)) return v;
  try {
    const p = JSON.parse(String(v));
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
};
const roles = (v: unknown): string => list(v).map(word).join(", ") || "no state role";
const join = (...parts: (string | undefined)[]): string => parts.map((p) => p?.trim()).filter(Boolean).join("\n\n");

export function ClarifyRequest(ctx: Ctx) {
  ctx.form("clarify", { message: join(String(ctx.variables.clarifyingQuestion ?? ""), `Your request so far:\n${ctx.variables.request}`) });
}

export async function PickItem(ctx: Ctx) {
  ctx.form("pick", {
    message: join("Here is what needs attention. Which item do you want to triage?", await ctx.files.read("attention.md")),
    display: { kind: "file", path: "attention.md", label: "What needs attention" },
  });
}

export async function ResolveConflict(ctx: Ctx) {
  let title = "";
  try {
    title = JSON.parse((await ctx.files.read("item.json")) ?? "{}").title ?? "";
  } catch {
    title = ""; // the message still names the item and its roles
  }
  ctx.form("conflict", {
    message: `#${word(ctx.variables.itemNumber).replace(/^#/, "")} ${title} carries conflicting state roles: ${roles(ctx.variables.stateRoles)}. Which one holds?`,
    display: { kind: "file", path: "item.json", label: "The item" },
  });
}

// The updated picture of a resumed item comes first, then the recommendation.
export async function GiveDirection(ctx: Ctx) {
  ctx.form("direction", {
    message: join(
      "Go on with the triage, close the item as already implemented, or apply a state right away (override…).",
      await ctx.files.read("picture.md"),
      await ctx.files.read("recommendation.md"),
    ),
    display: { kind: "file", path: "recommendation.md", label: "The recommendation" },
  });
}

export async function AnswerRound(ctx: Ctx) {
  ctx.form("answers", {
    message: join("Answer the round of questions, one answer per line. Set endGrilling to stop after these answers.", await ctx.files.read("questions.md")),
    display: { kind: "file", path: "questions.md", label: "The round's questions" },
  });
}

// Pre-filled with the recommendation; a claim lacking detail is a strong needs-info signal.
export async function ChooseOutcome(ctx: Ctx) {
  const v = ctx.variables;
  const recommended = word(v.recommendedState);
  const recommendation = (await ctx.files.read("recommendation.md")) ?? "";
  const implemented = /^\W*already implemented\W+yes\b/im.test(recommendation);
  const state =
    word(v.verificationResult) === "insufficientDetail" ? "needs-info" : recommended === "wontfix" ? (implemented ? "wontfix: already implemented" : "wontfix: rejected") : recommended;
  ctx.form("outcome", {
    message: join(
      `Confirm the final category and state. Nothing was posted yet. Recommended: ${word(v.recommendedCategory)}, ${recommended}.`,
      await ctx.files.read("verification.md"),
      await ctx.files.read("decisions.md"),
    ),
    default: { category: word(v.recommendedCategory), state },
    display: { kind: "file", path: "recommendation.md", label: "The recommendation" },
  });
}

export function ConfirmUnusual(ctx: Ctx) {
  ctx.form("unusual", { message: `This state transition looks unusual: from ${roles(ctx.variables.stateRoles)} to ${word(ctx.variables.targetState)}. Apply it anyway?` });
}

export async function ConfirmOverride(ctx: Ctx) {
  const asks = word(ctx.variables.asksBrief) === "true";
  ctx.form("override", {
    message: join(
      asks
        ? "Confirm the planned changes. There was no grilling session: do you want an agent brief? confirmWithBrief posts one, confirm posts none."
        : "Confirm the planned changes.",
      await ctx.files.read("plan.md"),
    ),
    display: { kind: "file", path: "plan.md", label: "The plan" },
  });
}

export async function ApprovePush(ctx: Ctx) {
  ctx.form("push", {
    message: join(`Commit and push ${ctx.variables.rejectionPath}, so that the closing comment can link to it?`, await ctx.files.read("rejection-entry.md")),
    display: { kind: "file", path: "rejection-entry.md", label: "The out-of-scope entry" },
  });
}

export async function ReferToEntry(ctx: Ctx) {
  const comment = ((await ctx.files.read("closing-comment.md")) ?? "").trimEnd();
  const path = String(ctx.variables.rejectionPath ?? "").trim();
  const reference = ctx.variables.pushApproved === true ? `Recorded in [${path}](${String(ctx.variables.rejectionUrl ?? "").trim()}).` : `Recorded in \`${path}\`.`;
  await ctx.files.write("rejection-comment.md", `${comment}\n\n${reference}\n`);
}
