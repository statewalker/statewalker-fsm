// Triggers of the gate, the review, the hand-over and the failure report.

import type { ProcessContext } from "../../../contract/context.ts";
import { written } from "../lib/events.ts";
import { type Anchors, isParseError, MAX_GATE_ATTEMPTS, P, type Review } from "../lib/package.ts";

export async function* runGate({ files }: ProcessContext) {
  const a = files.readJson<Anchors>(P.anchors);
  if (!a || isParseError(a)) {
    yield { event: "gateExhausted", reason: "anchors.json was not written" };
    return;
  }
  if (a.gatePassed) {
    yield { event: "gatePassed", reason: `attempt ${a.attempts}` };
    return;
  }
  const reason = a.failures.map((f) => `[${f.group}] ${f.message}`).join("; ");
  yield a.attempts >= MAX_GATE_ATTEMPTS
    ? { event: "gateExhausted", reason }
    : { event: "gateFailed", reason };
}

export async function* repairPackage({ changes }: ProcessContext) {
  const changed = changes.files.filter((f) => f.change !== "removed").map((f) => f.path);
  if (changed.length) yield { event: "packageRepaired", reason: `changed ${changed.join(", ")}` };
  else yield { event: "repairIneffective", reason: "no package file changed" };
}

export async function* review({ files, changes }: ProcessContext) {
  const r = files.readJson<Review>(P.review);
  if (!r || isParseError(r) || !written(changes, P.review))
    yield { event: "failed", reason: "no review decision recorded" };
  else if (r.decision === "approve") yield { event: "approved", reason: r.reviewer };
  else if (r.decision === "revise" && r.revisions <= 2)
    yield { event: "revisionRequested", reason: r.feedback };
  else
    yield {
      event: "failed",
      reason:
        r.decision === "revise"
          ? "more than two revisions asked"
          : `unknown decision "${r.decision}"`,
    };
}

export async function* handover({ files, changes }: ProcessContext) {
  if (files.exists(P.handover) && written(changes, P.handover)) yield "completed";
  else yield { event: "failed", reason: "no hand-over note" };
}

export async function* failure() {
  yield "reported";
}
