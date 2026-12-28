// Outside's handlers: the check of the agent's file (its problems, for the table); the chart's writes do the rest.
import { brief, json, list, outsideProblems } from "../../lib/check.ts";

type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
};

// The problems of the outside systems (model/outside.json against the inventory), and the reason a send-back gives.
export async function CheckSystems(ctx: Ctx) {
  const read = (p: string) => ctx.files.read(p);
  const problems: string[] = outsideProblems(
    json(await read("model/outside.json")),
    json(await read("model/inventory.json")),
  );
  ctx.variables.check = {
    problems,
    reason: problems.length ? `Check: ${brief(problems).join("; ")}.` : "",
  };
}
