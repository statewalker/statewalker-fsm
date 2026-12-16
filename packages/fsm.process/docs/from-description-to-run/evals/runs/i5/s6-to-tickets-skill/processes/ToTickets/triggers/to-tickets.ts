import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Tracker = { kind?: string; doc?: string; readyLabel?: string };
type Check = { visit: number; ok: boolean; reason?: string; order?: unknown[] };

const MAX_TRIES = 3;
const KIND_LOCAL = "local";
const NO_DOC = "A real tracker needs its tracker doc (the path /setup-matt-pocock-skills wrote): give the doc, or choose local files.";
const DEFAULT_FEEDBACK = "The user asked for a revision without saying what to change.";

export const CheckSetup = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker") as Tracker | undefined;
  return t?.kind
    ? { event: "configured", assign: { setupRoute: "configured" } }
    : { event: "missing", assign: { setupRoute: "missing" } };
});

export const AskSetup = observe({ watch: ["form:setup"] }, (d) => {
  const r = d.get("form:setup") as Request | undefined;
  if (r?.status === "declined") return "notConfigured";
  if (r?.status !== "answered") return undefined;
  const v = (r.answer?.value ?? {}) as Tracker;
  if (v.kind !== KIND_LOCAL && !v.doc) return { event: "unusable", facts: { reason: NO_DOC } };
  return { event: "configured", assign: { tracker: v } };
});

export const Gather = observe({ watch: ["file:/context.md"] }, (d) =>
  d.get("file:/context.md") ? "gathered" : undefined,
);

export const NeedExplore = observe({ watch: ["var:repo", "var:explored"] }, (d) => {
  const repo = d.get("var:repo") as string | undefined;
  const explored = d.get("var:explored") === true;
  return repo && !explored
    ? { event: "explore", assign: { exploreRoute: "explore", round: 1 } }
    : { event: "skip", assign: { exploreRoute: "skip", round: 1 } };
});

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) =>
  d.get("file:/exploration.md") ? "explored" : undefined,
);

export const Draft = observe(
  { watch: ["file:/tickets.json", "file:/breakdown.md", "var:draftedRound", "var:round"] },
  (d) => {
    const expected = Number(d.get("var:round") ?? 1);
    const got = Number(d.get("var:draftedRound"));
    return got === expected && d.get("file:/tickets.json") && d.get("file:/breakdown.md")
      ? "drafted"
      : undefined;
  },
);

export const Order = observe(
  { watch: ["var:orderCheck", "state:visit", "var:tries", "var:round"] },
  (d) => {
    const c = d.get("var:orderCheck") as Check | undefined;
    if (!c || c.visit !== d.get("state:visit")) return undefined;
    if (c.ok) return { event: "ordered", assign: { order: c.order } };
    const tries = Number(d.get("var:tries") ?? 0) + 1;
    const reason = c.reason ?? "The blocking edges are invalid.";
    if (tries >= MAX_TRIES)
      return { event: "failed", facts: { reason: `Gave up after ${tries} invalid drafts: ${reason}` }, assign: { tries } };
    return { event: "invalid", facts: { reason }, assign: { tries, round: Number(d.get("var:round") ?? 1) + 1 } };
  },
);

export const Quiz = observe({ watch: ["form:breakdown", "var:round"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { quiz: v } };
  return {
    event: "revise",
    facts: { reason: v.feedback || DEFAULT_FEEDBACK },
    assign: { quiz: v, round: Number(d.get("var:round") ?? 1) + 1, tries: 0 },
  };
});

export const PublishRoute = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker") as Tracker | undefined;
  if (!t?.kind) return undefined;
  return t.kind === KIND_LOCAL
    ? { event: "local", assign: { publishRoute: "local" } }
    : { event: "tracker", assign: { publishRoute: "tracker" } };
});

export const WriteLocal = observe({ watch: ["var:publishedFiles"] }, (d) => {
  const files = d.get("var:publishedFiles") as string[] | undefined;
  return files?.length ? "published" : undefined;
});

export const PublishTracker = observe({ watch: ["file:/published.md", "var:issueIds"] }, (d) =>
  d.get("file:/published.md") && d.get("var:issueIds") ? "published" : undefined,
);
