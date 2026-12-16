// SpecReview's triggers: every finding has a category and quotes a spec line; publication; the failure leaf.
import { observe } from "@statewalker/fsm.process/triggers";

const flat = (s: string) => s.replace(/[*_`>#-]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
const problems = (text: string, spec: string): string[] => {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("- "));
  if (!lines.length) return /No findings\./i.test(text) ? [] : ["The report has no `- ` finding lines and does not say `No findings.`"];
  const out: string[] = [];
  const body = flat(spec);
  for (const l of lines) {
    const m = /^- (missing|partial|scope creep|wrong):\s*"([^"]+)"/i.exec(l);
    if (!m) { out.push(`no category and quoted spec line: ${l}`); continue; }
    const notInSpec = m[2].trim().toLowerCase() === "(not in spec)";
    if (notInSpec && m[1].toLowerCase() !== "scope creep") out.push(`only scope creep may quote "(not in spec)": ${l}`);
    if (!notInSpec && !body.includes(flat(m[2]))) out.push(`the quote is not a line of the spec: ${l}`);
  }
  return out;
};

// Done when every finding names its category and quotes a line of the spec.
export const ReviewSpec = observe({ watch: ["file:/spec-review.md", "var:worst", "var:spec", "state:visit"] }, (d) => {
  const text = String(d.get("file:/spec-review.md") ?? "");
  if (!text.trim() || d.get("var:worst") === undefined) return "failed";
  const bad = problems(text, String(d.get("var:spec") ?? ""));
  if (!bad.length) return "written";
  if (((d.get("state:visit") as number) ?? 1) >= 3) return { event: "checkFailed", assign: { lastProblems: bad } };
  return { event: "unquoted", facts: { reason: `Check: ${bad.join("; ")}` } };
});

export const PublishSpec = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const SpecFailed = observe({ watch: ["state:visit"] }, () => "failed");
