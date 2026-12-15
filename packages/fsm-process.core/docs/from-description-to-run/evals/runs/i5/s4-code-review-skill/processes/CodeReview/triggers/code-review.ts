// CodeReview triggers. Pin and FindSpec check the agents' outputs; AskSpec loops back to FindSpec
// with a new round; Review joins this round's children by spawn key.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const NONE = "none";
const OK = "ok";
const BAD_REF = "badRef";

export const HasFixedPoint = observe({ watch: ["state:visit", "var:fixedPoint"], }, (d) => {
  const fp = d.get("var:fixedPoint") as string | undefined;
  return fp && String(fp).trim()
    ? { event: "given", assign: { route: "given" } }
    : { event: "missing", assign: { route: "missing" } };
});

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const fp = r?.status === "answered" ? r.answer?.value?.fixedPoint : undefined;
  return fp ? { event: "answered", assign: { fixedPoint: String(fp).trim() } } : undefined;
});

export const Pin = observe({ watch: ["var:pinStatus"] }, (d) => {
  const s = d.get("var:pinStatus") as string | undefined;
  if (!s) return undefined;
  if (s === OK) return { event: "pinned", assign: { specRound: 1 } };
  if (s === BAD_REF) return "badRef";
  return "emptyDiff";
});

export const FindSpec = observe(
  { watch: ["var:searchedRound", "var:specRound", "var:specSource", "var:specPath"] },
  (d) => {
    const round = Number(d.get("var:specRound") ?? 1);
    if (Number(d.get("var:searchedRound")) !== round) return undefined;
    const source = String(d.get("var:specSource") ?? NONE).trim();
    if (source && source.toLowerCase() !== NONE) return { event: "found", assign: { hasSpec: true } };
    const asked = d.get("var:specPath") as string | undefined;
    const reason = asked ? `No spec was found at ${asked}, nor in the commits or under docs/, specs/, .scratch/.` : "No spec was found in the commits, the arguments or under docs/, specs/, .scratch/.";
    return { event: "notFound", facts: { reason }, assign: { hasSpec: false, searchNote: reason } };
  },
);

export const AskSpec = observe({ watch: ["form:spec", "var:specRound"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === NONE) return { event: "noSpec", assign: { specAnswer: v, hasSpec: false } };
  const round = Number(d.get("var:specRound") ?? 1) + 1;
  return { event: "pathGiven", assign: { specAnswer: v, specPath: String(v.path ?? "").trim(), specRound: round, searchNote: null } };
});

export const FindStandards = observe({ watch: ["var:standardsSources"] }, (d) =>
  d.get("var:standardsSources") ? "listed" : undefined,
);

export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Report = observe({ watch: ["file:/review.md", "var:summary"] }, (d) =>
  d.get("file:/review.md") && d.get("var:summary") ? "reported" : undefined,
);
