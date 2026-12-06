// Handler layer "tools": the states whose work is deterministic code. Each export named after a
// state runs on the state's entry, writes the state's declared outputs and sets ctx.result; the
// state's trigger decides from what is on disk.

import type { ProcessContext } from "../../../../contract/context.ts";
import { compute, tableMarkdown } from "../../lib/compute.ts";
import {
  type AuditResults,
  FINDINGS,
  type Fill,
  type Part,
  type Provenance,
  Q,
  readJsonOf,
  readPart,
  readTemplate,
  validatePart,
} from "../../lib/model.ts";
import { checkProvenance } from "../../lib/provenance.ts";

export function CheckCollection(ctx: ProcessContext) {
  const documents = ctx.files.glob(Q.documents);
  ctx.vars.documents = documents;
  ctx.result = { ok: true, data: { documents } };
}

export function NextTab(ctx: ProcessContext) {
  const t = readTemplate(ctx.files);
  const passedOver = Array.isArray(ctx.vars.passedOver)
    ? [...(ctx.vars.passedOver as string[])]
    : [];
  if (
    ctx.event === "tabPassedOver" &&
    typeof ctx.vars.currentTab === "string" &&
    !passedOver.includes(ctx.vars.currentTab)
  )
    passedOver.push(ctx.vars.currentTab);
  const next = t?.tabs.find(
    (tab) =>
      !passedOver.includes(tab.id) &&
      validatePart(t, tab.id, readPart(ctx.files, tab.id)).length > 0,
  );
  ctx.vars.passedOver = passedOver;
  ctx.vars.currentTab = next?.id ?? null;
  ctx.result = {
    ok: !!t,
    data: { currentTab: next?.id ?? null, passedOver },
    error: t ? undefined : "the template is not usable",
  };
}

export function Compute(ctx: ProcessContext) {
  const t = readTemplate(ctx.files);
  if (!t) {
    ctx.result = { ok: false, error: "the template is not usable" };
    return;
  }
  const passedOver = Array.isArray(ctx.vars.passedOver) ? (ctx.vars.passedOver as string[]) : [];
  const parts: Record<string, Part | undefined> = {};
  for (const tab of t.tabs) {
    const part = readPart(ctx.files, tab.id);
    parts[tab.id] = part && !validatePart(t, tab.id, part).length ? part : undefined;
  }
  const { data, fill } = compute(t, parts, passedOver);
  ctx.files.writeJson(Q.data, data);
  ctx.files.writeText(Q.table, tableMarkdown(t, data));
  ctx.files.writeJson(Q.fill, fill);
  ctx.result = {
    ok: fill.filled > 0,
    data: fill,
    error: fill.filled ? undefined : "no tab could be merged",
  };
}

export function CheckProvenance(ctx: ProcessContext) {
  const t = readTemplate(ctx.files);
  const data = readJsonOf<Parameters<typeof checkProvenance>[1]>(ctx.files, Q.data);
  if (!t || !data) {
    ctx.result = { ok: false, error: "template or data.json is missing" };
    return;
  }
  const provenance = checkProvenance(t, data, ctx.files);
  ctx.files.writeJson(Q.provenance, provenance);
  ctx.result = { ok: true, data: provenance.summary };
}

export function Handover(ctx: ProcessContext) {
  const ws = ctx.files;
  const lines: string[] = ["# Metrics analysis — hand-over", ""];
  if (ctx.event === "noStage") {
    lines.push(
      "No stage: the workspace holds neither a usable template nor a house workbook in `.qa/examples/`. Nothing was produced.",
    );
  } else {
    const t = readTemplate(ws);
    const fill = readJsonOf<Fill>(ws, Q.fill);
    const prov = readJsonOf<Provenance>(ws, Q.provenance);
    const audit = readJsonOf<AuditResults>(ws, Q.audit);
    const shipsWithFindings = ctx.event === "findingsRemain" || ctx.event === "refineIneffective";
    const findings = shipsWithFindings
      ? (audit?.rulings ?? []).filter((r) => FINDINGS.includes(r.ruling))
      : [];
    const exceptions = new Set(
      (prov?.results ?? []).filter((r) => r.verdict !== "match").map((r) => r.id),
    );
    const unruled = shipsWithFindings
      ? [...exceptions].filter((id) => !(audit?.rulings ?? []).some((r) => r.id === id))
      : [];
    const absent = (prov?.results ?? []).filter((r) => r.verdict === "empty");
    const ruling = (id: string) => audit?.rulings.find((r) => r.id === id);
    lines.push(
      "## Table",
      "",
      `\`${Q.table}\` — ${t?.name ?? "?"}: ${fill?.filled ?? 0} of ${fill?.tabs ?? 0} tabs filled${fill?.formulaErrors.length ? `, formula errors: ${fill.formulaErrors.join("; ")}` : ""}.`,
      "",
      "## Audit",
      "",
      prov
        ? Object.entries(prov.summary)
            .map(([k, n]) => `${k}: ${n}`)
            .join(", ")
        : "No provenance check ran.",
      vars(ctx).refined ? "One refinement pass ran." : "No refinement pass was needed.",
      "",
      "## Unresolved",
      "",
      ...(findings.length || unruled.length
        ? [
            ...findings.map(
              (f) =>
                `- ${f.id}: ${f.ruling}${f.value !== undefined ? ` (the source prints ${f.value})` : ""} — ${f.note ?? ""}`,
            ),
            ...unruled.map((id) => `- ${id}: no ruling`),
          ]
        : ["None."]),
      "",
      "## Absent in source",
      "",
      ...(absent.length
        ? absent.map(
            (r) => `- ${r.label} (${r.id}): ${ruling(r.id)?.note ?? r.searched ?? "not found"}`,
          )
        : ["None."]),
      "",
      "## Passed over",
      "",
      ...(fill?.passedOver.length
        ? fill.passedOver.map(
            (id) => `- tab ${id}: no valid part after three attempts; merged blank`,
          )
        : ["None."]),
    );
  }
  ws.writeText(Q.handover, `${lines.join("\n")}\n`);
  ctx.result = { ok: true };
}

export function Failed(ctx: ProcessContext) {
  const f = (ctx.vars.failure ?? {}) as { state?: string; reason?: string };
  ctx.files.writeText(
    Q.failure,
    `# Metrics analysis — failed\n\nState: ${f.state ?? "?"}\n\nReason: ${f.reason ?? "?"}\n`,
  );
  ctx.result = { ok: true };
}

const vars = (ctx: ProcessContext) => ctx.vars as { refined?: boolean };
