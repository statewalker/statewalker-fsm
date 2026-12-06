// Triggers of Compute, Audit, Refine, Handover and Failed.

import type { ProcessContext } from "../../../contract/context.ts";
import {
  type AuditResults,
  FINDINGS,
  type Fill,
  MAX_RULING_ATTEMPTS,
  type Provenance,
  Q,
  readJsonOf,
  retryOr,
  written,
} from "../lib/model.ts";

export async function* compute({ files, changes, result }: ProcessContext) {
  const fill = readJsonOf<Fill>(files, Q.fill);
  if (!result?.ok || !fill || !written(changes, Q.fill) || !files.exists(Q.table))
    yield { event: "failed", reason: result?.error ?? "no table was written" };
  else
    yield {
      event: "tableFilled",
      reason: `${fill.filled}/${fill.tabs} tabs, ${fill.formulaErrors.length} formula errors`,
    };
}

export async function* checkProvenance({ files }: ProcessContext) {
  const p = readJsonOf<Provenance>(files, Q.provenance);
  if (!p) {
    yield { event: "failed", reason: "provenance.json was not written" };
    return;
  }
  const exceptions = p.results.filter((r) => r.verdict !== "match");
  if (exceptions.length)
    yield {
      event: "needsRuling",
      reason: Object.entries(p.summary)
        .map(([k, n]) => `${k} ${n}`)
        .join(", "),
    };
  else yield { event: "auditClean", reason: `${p.results.length} values match their sources` };
}

export async function* ruleFindings(ctx: ProcessContext) {
  const { files, vars, changes } = ctx;
  const p = readJsonOf<Provenance>(files, Q.provenance);
  const a = readJsonOf<AuditResults>(files, Q.audit);
  const rulings = written(changes, Q.audit) && Array.isArray(a?.rulings) ? a.rulings : [];
  const ruled = new Set(rulings.map((r) => r.id));
  const unruled = (p?.results ?? [])
    .filter((r) => r.verdict !== "match" && !ruled.has(r.id))
    .map((r) => r.id);
  const findings = rulings.filter((r) => FINDINGS.includes(r.ruling));
  if (unruled.length) {
    yield retryOr(
      ctx,
      "rulingsIncomplete",
      "findingsRemain",
      `no ruling for ${unruled.join(", ")}`,
      MAX_RULING_ATTEMPTS,
    );
    return;
  }
  const reason = findings.map((f) => `${f.id}: ${f.ruling}`).join("; ");
  if (!findings.length)
    yield { event: "auditClean", reason: `${rulings.length} exception(s) ruled, no finding` };
  else if (vars.refined !== true) yield { event: "findingsFound", reason };
  else yield { event: "findingsRemain", reason };
}

export async function* refine({ changes }: ProcessContext) {
  const changed = changes.files
    .filter((f) => f.change !== "removed" && f.path.startsWith(`${Q.tabsDir}/`))
    .map((f) => f.path);
  if (changed.length) yield { event: "refined", reason: `changed ${changed.join(", ")}` };
  else yield { event: "refineIneffective", reason: "no part changed" };
}

export async function* handover({ files, changes }: ProcessContext) {
  if (files.exists(Q.handover) && written(changes, Q.handover)) yield "completed";
  else yield { event: "failed", reason: "no hand-over was written" };
}

export async function* failure() {
  yield "reported";
}
