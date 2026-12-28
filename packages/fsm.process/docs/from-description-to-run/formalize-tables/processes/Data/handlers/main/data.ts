// Data's handlers: the check of the agent's file (its problems, for the table); the chart's writes do the rest.
import { brief, dataProblems, json, list } from "../../lib/check.ts";

type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
};

// The problems of the data (model/data.json against the inventory), and the reason a send-back gives.
export async function CheckData(ctx: Ctx) {
  const read = (p: string) => ctx.files.read(p);
  const problems: string[] = dataProblems(
    json(await read("model/data.json")),
    json(await read("model/inventory.json")),
  );
  ctx.variables.check = {
    problems,
    reason: problems.length ? `Check: ${brief(problems).join("; ")}.` : "",
  };
}
