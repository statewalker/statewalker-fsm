// Triggers of Intake. Each reads the workspace the handlers (or the agent) left and yields the
// event that moves the process on. No engine import: only the contract's types.

import type { ProcessContext } from "../../../contract/context.ts";
import {
  changedFiles,
  exampleResidue,
  isParseError,
  Q,
  retryOr,
  type Template,
  validateTemplate,
  written,
} from "../lib/model.ts";

export async function* checkTemplate({ files, vars }: ProcessContext) {
  const t = files.readJson<Template>(Q.template);
  const usable = t && !isParseError(t) && validateTemplate(t).length === 0;
  const rebuild = vars.rebuildTemplate === true || vars.rebuildTemplate === "true";
  const examples = files.glob(Q.examples);
  if (usable && !rebuild) yield { event: "templateReady", reason: `reusing ${Q.template}` };
  else if (examples.length)
    yield {
      event: "templateMissing",
      reason: rebuild ? "rebuild asked" : t ? "the template is not usable" : "no template yet",
    };
  else yield { event: "noStage", reason: "neither a usable template nor a house workbook" };
}

export async function* buildTemplate(ctx: ProcessContext) {
  const { files, changes } = ctx;
  const t = files.readJson<Template>(Q.template);
  const problems: string[] = [];
  if (!t) problems.push("template.json was not written");
  else if (isParseError(t)) problems.push("template.json does not parse");
  else {
    if (!written(changes, Q.template)) problems.push("template.json was not written in this stage");
    problems.push(...validateTemplate(t));
    const text = files.readText(Q.template) ?? "";
    const residue = files
      .glob(Q.examples)
      .flatMap((f) => exampleResidue(files.readText(f) ?? ""))
      .filter((v) => text.includes(v));
    if (residue.length)
      problems.push(`the template carries the example's values: ${residue.slice(0, 5).join(", ")}`);
  }
  if (problems.length) yield retryOr(ctx, "templateInvalid", "failed", problems.join("; "));
  else yield { event: "templateBuilt", reason: `${(t as Template).tabs.length} tabs` };
}

export async function* checkCollection({ vars }: ProcessContext) {
  const docs = Array.isArray(vars.documents) ? vars.documents : [];
  if (docs.length) yield { event: "documentsFound", reason: `${docs.length} document(s)` };
  else yield { event: "documentsMissing", reason: `${Q.documentsDir}/ is empty` };
}

export async function* requestDocuments({ changes }: ProcessContext) {
  const added = changedFiles(changes, Q.documentsDir);
  if (added.length) yield { event: "documentsProvided", reason: `added ${added.join(", ")}` };
  else yield { event: "failed", reason: "no document was provided" };
}
