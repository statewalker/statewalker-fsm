// PROTOTYPE product-report autopilot script: a scripted user. It acts only through intents (`act`),
// exactly as the UI buttons do. It steers once (hints for gaps, a revision for unsupported
// claims) and accepts on the second visit.

/** What the scripted user knows that the process does not: which document holds what. */
const USER_KNOWLEDGE = { a11y: "d5", terms: "d3" };

export const autopilot = {
  ReviewTemplate({ world, act }) {
    for (const issue of world.template.issues)
      act("setGuidance", issue.section, "Rate the product and list its points of attention.");
    act("approveTemplate");
  },
  Requirements({ act }) {
    act("acceptAllSuggestions");
    act("settleRequirements");
  },
  ConfirmToc: ({ act }) => act("confirmToc"),
  ReviewGaps({ world, visit, act }) {
    if (visit === 1) {
      for (const p of world.toc)
        if (p.gaps.length && USER_KNOWLEDGE[p.id]) act("hint", p.id, USER_KNOWLEDGE[p.id]);
      if (!act("retryGaps")?.error) return;
    }
    act("acceptGaps");
  },
  ReviewReport({ world, visit, act }) {
    const unsupported = [
      ...new Set(world.findings.filter((f) => f.kind === "unsupported").map((f) => f.part)),
    ];
    if (visit === 1 && unsupported.length) {
      for (const id of unsupported) act("markRevise", id, "Remove the claim without a source.");
      act("requestRevision");
    } else act("approveReport");
  },
};
