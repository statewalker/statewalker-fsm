// Triggers of the intake states. A trigger reads the context the handlers left and yields the
// event that moves the process on.

import type { ProcessContext } from "../../../contract/context.ts";
import { changedFiles } from "../lib/events.ts";
import { type Anchors, isParseError, P } from "../lib/package.ts";

export async function* checkExisting({ files, vars }: ProcessContext) {
  if (vars.forceRebuild === true || vars.forceRebuild === "true") {
    yield { event: "buildRequired", reason: "rebuild asked" };
    return;
  }
  const anchors = files.readJson<Anchors>(P.anchors);
  const template = files.readJson(P.template);
  if (
    anchors &&
    !isParseError(anchors) &&
    anchors.gatePassed &&
    template &&
    !isParseError(template)
  )
    yield { event: "templateReusable", reason: `gate passed at ${anchors.checkedAt}` };
  else
    yield {
      event: "buildRequired",
      reason: anchors ? "the home's gate did not pass" : "the home is empty",
    };
}

export async function* collectExamples({ vars }: ProcessContext) {
  const examples = Array.isArray(vars.examples) ? vars.examples : [];
  if (examples.length) yield { event: "examplesFound", reason: `${examples.length} example(s)` };
  else yield { event: "examplesMissing", reason: "examples/ holds no report" };
}

export async function* requestExamples(ctx: ProcessContext) {
  const added = changedFiles(ctx.changes, P.examples);
  if (added.length) yield { event: "examplesProvided", reason: `added ${added.join(", ")}` };
  else yield { event: "failed", reason: "no example report was provided" };
}
