// Section's triggers. Review gives up after two rounds of fixes: a fix verdict then accepts the
// section as it is, its notes kept (remainingNotes). An unusable verdict is asked again, counted
// in the same bound.
import { observe } from "@statewalker/fsm.process/triggers";

const MAX_FIX_ROUNDS = 2;

export const Draft = observe({ watch: ["file:/section.md"] }, (d) =>
  String(d.get("file:/section.md") ?? "").trim() ? "drafted" : undefined,
);

const notesText = (v: unknown) =>
  (Array.isArray(v) ? v.map(String).join("\n") : String(v ?? "")).trim();

export const Review = observe({ watch: ["var:verdict", "var:notes", "var:fixRounds"] }, (d) => {
  const raw = d.get("var:verdict");
  if (raw === undefined) return undefined;
  const verdict = String(raw).replace(/["'\s.]/g, "").toLowerCase();
  const notes = notesText(d.get("var:notes"));
  const rounds = (d.get("var:fixRounds") as number | undefined) ?? 0;
  if (verdict === "accept") return { event: "accepted", assign: { remainingNotes: "" } };
  const usable = verdict === "fix" && notes !== "";
  if (rounds >= MAX_FIX_ROUNDS) {
    const kept = usable ? notes : notes || `The reviewer gave no usable verdict (${String(raw)}).`;
    return { event: "accepted", assign: { remainingNotes: kept } };
  }
  if (!usable) {
    return {
      event: "unclear",
      facts: { reason: `The verdict must be accept, or fix with notes listing what to fix; got "${String(raw)}"${notes ? "" : " without notes"}.` },
      assign: { fixRounds: rounds + 1 },
    };
  }
  return { event: "fix", facts: { reason: notes }, assign: { fixRounds: rounds + 1 } };
});

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const Fail = observe({ watch: ["state:visit"] }, () => "failed");
