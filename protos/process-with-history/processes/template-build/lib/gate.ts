// The acceptance gate: checks the package in the template home against the examples.
// A stand-in for productreport__check_anchors, reduced to what Markdown examples can show.

import type { Files } from "../../../contract/context.ts";
import {
  type ExampleDescription,
  type GateFailure,
  isParseError,
  normalizeHeading,
  P,
  PHASES,
  type TemplateJson,
} from "./package.ts";

export function readDescriptions(ws: Files): ExampleDescription[] {
  return ws
    .glob(P.descriptions)
    .map((p) => ws.readJson<ExampleDescription>(p))
    .filter((d): d is ExampleDescription => !!d && !isParseError(d) && Array.isArray(d.outline));
}

export function checkPackage(ws: Files): GateFailure[] {
  const failures: GateFailure[] = [];
  const fail = (group: string, message: string) => failures.push({ group, message });

  const template = ws.readJson<TemplateJson>(P.template);
  if (!template) return [{ group: "PARSE", message: "template.json is missing" }];
  if (isParseError(template))
    return [{ group: "PARSE", message: `template.json does not parse: ${template.__error}` }];

  for (const path of [P.template, P.styleGuide, P.contentSchema, P.notes]) {
    const text = ws.readText(path) ?? "";
    const m = text.match(/<<[A-Z0-9_:\- ]+>>/);
    if (m) fail("PLACEHOLDER", `${path} still holds ${m[0]}`);
  }

  const sections = Object.entries(template.sections ?? {});
  const boxes = Object.entries(template.info_boxes ?? {});
  if (!sections.length) fail("STRUCTURE", "template.json declares no section");
  const ids = new Set([...sections.map(([id]) => id), ...boxes.map(([id]) => id)]);
  const flow = template.layout?.flow ?? [];
  for (const id of flow)
    if (!ids.has(id))
      fail("STRUCTURE", `layout.flow names "${id}", which is neither a section nor an info box`);
  for (const id of ids)
    if (!flow.includes(id)) fail("STRUCTURE", `"${id}" is missing from layout.flow`);

  for (const [id, s] of sections) {
    if (s.type === "prose" && !PHASES.includes(s.phase))
      fail("PHASE", `section "${id}" has phase "${s.phase}"`);
    if ((s.phase === "analysis" || s.phase === "both") && !s.analysis?.guidance)
      fail("PHASE", `section "${id}" is ${s.phase} but has no analysis.guidance`);
  }

  const descriptions = readDescriptions(ws);
  const printed = new Set(
    descriptions.flatMap((d) => d.outline.map((o) => normalizeHeading(o.heading))),
  );
  for (const [id, s] of sections)
    if (!printed.has(normalizeHeading(s.heading)))
      fail("EXAMPLE", `section "${id}" heading "${s.heading}" is printed by no example`);
  for (const [id, b] of boxes)
    if (!printed.has(normalizeHeading(b.title)))
      fail("EXAMPLE", `info box "${id}" title "${b.title}" is printed by no example`);

  const guide = ws.readText(P.styleGuide);
  if (guide === undefined) fail("CHECKLIST", "style_guide.md is missing");
  else {
    const headings = new Set([...guide.matchAll(/^###\s+(.+?)\s*$/gm)].map((m) => m[1]));
    for (const [id, s] of sections)
      if (!headings.has(s.heading))
        fail("CHECKLIST", `style_guide.md has no "### ${s.heading}" checklist (section "${id}")`);
  }

  const schema = ws.readText(P.contentSchema);
  if (schema === undefined) fail("SCHEMA", "content_schema.md is missing");
  else
    for (const id of ids)
      if (!schema.includes(`"${id}"`)) fail("SCHEMA", `content_schema.md never names "${id}"`);

  const desk = ws.readText(P.deskRules);
  if (desk !== undefined && ws.readText(P.homeDeskRules) !== desk)
    fail("DESK", "desk_rules.md is not carried over verbatim into the template home");

  if (!(ws.readText(P.notes) ?? "").trim())
    fail("NOTES", "derivation_notes.md is missing or empty");
  return failures;
}
