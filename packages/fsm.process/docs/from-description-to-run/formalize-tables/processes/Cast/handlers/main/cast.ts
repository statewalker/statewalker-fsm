// Cast's handlers: the check of the agent's file (its problems, for the table); the chart's writes do the rest.
import { brief, castProblems, json, list } from "../../lib/check.ts";

type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
};

// The problems of the roles (model/cast.json against the inventory), and the reason a send-back gives.
export async function CheckRoles(ctx: Ctx) {
  const read = (p: string) => ctx.files.read(p);
  const problems: string[] = castProblems(
    json(await read("model/cast.json")),
    json(await read("model/inventory.json")),
  );
  ctx.variables.check = {
    problems,
    reason: problems.length ? `Check: ${brief(problems).join("; ")}.` : "",
  };
}
