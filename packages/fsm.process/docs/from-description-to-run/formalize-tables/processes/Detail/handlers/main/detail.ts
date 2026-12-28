// Detail's handlers: the parent's files for one phase in as a map (and the harness), the fragment out as one shared
// JSON file, phases/<phase>.json, which Formalize's Merge assembles.

import { phaseCheck } from "../../lib/check-phase.ts";
import harness from "../../lib/harness.json";

type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  enteredReason?: string;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
  };
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
};
async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text)
    await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

// The harness (the study's harness.mjs): the phase wrapped in a process <Phase>Alone (a Seed leaf setting the phase's
// inputs from start parameters, the phase, its exits out of the run), or with one phase the phase itself as the root,
// written under .scratch/harness/processes with the phase's prompts and child processes, then validated.

export async function Prepare(ctx: Ctx) {
  if (ctx.variables.previous)
    await ctx.files.write("previous.json", `${JSON.stringify(ctx.variables.previous, null, 2)}\n`);
  const files: Record<string, string> = ctx.variables.files ?? {};
  for (const [p, t] of Object.entries(files)) await ctx.files.write(p, String(t));
  await ctx.files.write("tools/harness.mjs", harness.text);
  ctx.variables.given = [...Object.keys(files), "tools/harness.mjs"];
}
// The fragment: every file written but the logs and the scratch folder.
export async function Publish(ctx: Ctx) {
  const files: Record<string, string> = {};
  for (const p of Array.isArray(ctx.variables.written) ? ctx.variables.written : []) {
    const path = String(p).replace(/^\/+/, "");
    if (/^(logs|\.scratch|tools)\//.test(path)) continue;
    const t = await ctx.files.read(path);
    if (t !== undefined) files[path] = t;
  }
  await share(
    ctx,
    `phases/${ctx.variables.phase}.json`,
    JSON.stringify({ round: ctx.variables.round, files }),
  );
  ctx.variables.published = `phases/${ctx.variables.phase}.json@${ctx.variables.round}`;
}
// The phase's check: the files and variables it reads, its problems into `check`.
const READS = [
  "phase.json",
  "events.json",
  "residue.json",
  "logs/validate.txt",
  "model/model.json",
  "context.json",
  "plan.json",
];
export async function CheckPhase(ctx: Ctx) {
  const files = new Map<string, string | undefined>();
  for (const p of READS) files.set(`file:/${p}`, await ctx.files.read(p));
  ctx.variables.check = phaseCheck({
    get: (k) => (k.startsWith("file:") ? files.get(k) : ctx.variables[k.replace(/^var:/, "")]),
  });
}
