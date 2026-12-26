// Code's triggers: the library must validate with no error and no warning.
import { observe } from "@statewalker/fsm.process/triggers";

const REVISE = "revise";
const CHECK_FAILED = "checkFailed";
const VALIDATE_LOG = "out/logs/validate.txt";
const text = (v: unknown): string => (typeof v === "string" ? v : "");
const json = (v: unknown): any => {
  const t = text(v).trim();
  if (!t) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
};
const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const brief = (problems: string[]) => (problems.length > 8 ? [...problems.slice(0, 8), `and ${problems.length - 8} more`] : problems);

// The bounded check: a counter for the checked state, reset when it succeeds; the third failure is checkFailed.
function bounded(problems: string[], tries: unknown, ok: string) {
  if (!problems.length) return { event: ok, assign: { tries: 0 } };
  const n = Number(tries ?? 0) + 1;
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3 ? { event: CHECK_FAILED, facts: { reason } } : { event: REVISE, facts: { reason }, assign: { tries: n } };
}

export const Prepare = observe({ watch: ["var:given"] }, (d) => (Array.isArray(d.get("var:given")) ? "prepared" : undefined));

// A problem of written alone (a path outside the code's folders, no file listed) asks for written only: the reason
// says so, and the agent rewrites no file (fz2/s3: a send-back about written rewrote every file).
const OTHERS = /^out\/processes\/[^/]+\/(scripted\/(index\.ts|standins\.json)|prompts\/|lib\/)/;
function codeProblems(validate: string, written: unknown): string[] {
  const problems: string[] = [];
  if (!validate.trim()) problems.push("out/logs/validate.txt is empty: keep the validator's whole output there");
  else {
    if (!/^valid: /m.test(validate)) problems.push("out/logs/validate.txt has no valid: line");
    for (const line of validate.split("\n")) if (/^(error|warning)[ :]/.test(line)) problems.push(line.slice(0, 200));
  }
  const files = list(written);
  const listing: string[] = [];
  if (!files.length) listing.push("written lists no file");
  // The validator's log is a declared output the prompt asks for: written may name it beside the code.
  for (const p of files)
    if (String(p) !== VALIDATE_LOG && (!/^out\/processes\/[^/]+\/(triggers|handlers|scripted)\//.test(String(p)) || OTHERS.test(String(p))))
      listing.push(`written names ${p}, outside out/processes/<Name>/{triggers,handlers,scripted}/ (scripted/index.ts and standins.json are not the code's) and ${VALIDATE_LOG}`);
  if (files.length && !files.some((p) => String(p) !== VALIDATE_LOG)) listing.push("written names no code file");
  if (!problems.length && listing.length) return [`written only (rewrite no file): ${listing.join("; ")}`];
  return [...problems, ...listing];
}
// The counter is reset only once CheckCode passes too (listed keeps it).
export const WriteCode = observe({ watch: ["file:/out/logs/validate.txt", "var:written", "var:tries"] }, (d) => {
  const r = bounded(codeProblems(text(d.get("file:/out/logs/validate.txt")), d.get("var:written")), d.get("var:tries"), "listed");
  return r.event === "listed" ? "listed" : r;
});

// One counter (tries) with WriteCode's check: a send-back from either half goes to WriteCode.
export const CheckCode = observe({ watch: ["var:fixtureProblems", "var:tries"] }, (d) => {
  const problems = d.get("var:fixtureProblems");
  if (!Array.isArray(problems)) return undefined;
  return bounded(problems.map(String), d.get("var:tries"), "checked");
});

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
export const Stopped = observe({ watch: ["var:stopped"] }, (d) => (d.get("var:stopped") !== undefined ? "checkFailed" : undefined));
// timedOut is no failure: to fail the parent, a leaf returns failed at once.
export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");
