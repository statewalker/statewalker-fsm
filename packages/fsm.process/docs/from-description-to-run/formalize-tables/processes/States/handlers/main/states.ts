// States's handlers: the check of the agent's file (its problems, for the table); the chart's writes do the rest.
import { brief, json, list, statesProblems } from "../../lib/check.ts";

type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
};

// The problems of the states (model/states.json against the inventory), and the reason a send-back gives.
export async function CheckStates(ctx: Ctx) {
  const read = (p: string) => ctx.files.read(p);
  const problems: string[] = statesProblems(
    json(await read("model/states.json")),
    json(await read("model/inventory.json")),
    list(json(await read("model/answers.json"))),
  );
  ctx.variables.check = {
    problems,
    reason: problems.length ? `Check: ${brief(problems).join("; ")}.` : "",
  };
}
