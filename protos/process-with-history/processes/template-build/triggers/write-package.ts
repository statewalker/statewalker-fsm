// Triggers of WritePackage: each document checked from what is on disk.

import type { ProcessContext } from "../../../contract/context.ts";
import { retryOr, written } from "../lib/events.ts";
import { isParseError, P, type Structure, type TemplateJson } from "../lib/package.ts";

export async function* writeTemplate(ctx: ProcessContext) {
  const t = ctx.files.readJson<TemplateJson>(P.template);
  const s = ctx.files.readJson<Structure>(P.structure);
  const problems: string[] = [];
  if (!t) problems.push("template.json is missing");
  else if (isParseError(t)) problems.push("template.json does not parse");
  else {
    if (!written(ctx.changes, P.template))
      problems.push("template.json was not written in this stage");
    if (/<<[A-Z0-9_:\- ]+>>/.test(ctx.files.readText(P.template) ?? ""))
      problems.push("a <<PLACEHOLDER>> is left");
    const ids = new Set(Object.keys(t.sections ?? {}));
    for (const sec of (s && !isParseError(s) ? s.sections : []) ?? [])
      if (!ids.has(sec.id)) problems.push(`section "${sec.id}" of structure.json is missing`);
    if (!Array.isArray(t.layout?.flow)) problems.push("layout.flow is missing");
  }
  if (problems.length) yield retryOr(ctx, "templateInvalid", "failed", problems.join("; "));
  else yield "templateWritten";
}

export async function* writeStyleGuide(ctx: ProcessContext) {
  const t = ctx.files.readJson<TemplateJson>(P.template);
  const guide = ctx.files.readText(P.styleGuide);
  if (!guide) {
    yield retryOr(ctx, "styleGuideIncomplete", "failed", "style_guide.md is missing");
    return;
  }
  const headings = new Set([...guide.matchAll(/^###\s+(.+?)\s*$/gm)].map((m) => m[1]));
  const missing = Object.values(t && !isParseError(t) ? t.sections : {})
    .map((s) => s.heading)
    .filter((h) => !headings.has(h));
  if (missing.length)
    yield retryOr(ctx, "styleGuideIncomplete", "failed", `no checklist for: ${missing.join(", ")}`);
  else yield "styleGuideWritten";
}

export async function* writeContentSchema(ctx: ProcessContext) {
  const t = ctx.files.readJson<TemplateJson>(P.template);
  const schema = ctx.files.readText(P.contentSchema);
  if (!schema) {
    yield retryOr(ctx, "contentSchemaIncomplete", "failed", "content_schema.md is missing");
    return;
  }
  const ids =
    t && !isParseError(t)
      ? [...Object.keys(t.sections ?? {}), ...Object.keys(t.info_boxes ?? {})]
      : [];
  const missing = ids.filter((id) => !schema.includes(`"${id}"`));
  if (missing.length)
    yield retryOr(
      ctx,
      "contentSchemaIncomplete",
      "failed",
      `ids never named: ${missing.join(", ")}`,
    );
  else yield "contentSchemaWritten";
}

export async function* renderSkeleton(ctx: ProcessContext) {
  const t = ctx.files.readJson<TemplateJson>(P.template);
  const md = ctx.files.readText(P.skeleton);
  if (!ctx.result?.ok || !md || !t || isParseError(t)) {
    yield { event: "failed", reason: ctx.result?.error ?? "no skeleton" };
    return;
  }
  const missing = Object.values(t.sections).filter((s) => !md.includes(`## ${s.heading}`));
  if (missing.length)
    yield { event: "failed", reason: `skeleton lacks ${missing.map((s) => s.heading).join(", ")}` };
  else yield "skeletonRendered";
}
