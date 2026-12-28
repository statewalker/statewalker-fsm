// One AI agent that runs the whole workflow from its description, with the same operations as tools (bridge.mjs).
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { CLAUDE_TIERS } from "../../../../src/node/index.ts";
import { withStandard } from "../../engine/standard.ts";
import type { Json } from "../cases.ts";
import { claude } from "./claude.ts";
import { iso, type SideOptions, type Work } from "./side.ts";

const RULES = (
  source: string,
  people: string[],
) => `You run the process below for real people and real systems, from its start to its end, for one event. Nobody watches over it: what you do not do is not done.

<process>
${source}
</process>

Your tools are the systems. A call that fails with "timed out" may have happened all the same. A system that is down may be back later: rest, and try again. People you can ask: ${people.join(", ")}.

Each time you are woken you see the time and what has come in. Do what is due now, then rest by returning:
- \`wakeAt\`: when to wake you even if nobody answers (ISO time, UTC), or "" for only when somebody answers;
- \`ended\`: how the process ended, once all is done, in a few words; else "".`;
const TURN = {
  type: "object",
  additionalProperties: false,
  required: ["wakeAt", "ended"],
  properties: { wakeAt: { type: "string" }, ended: { type: "string" } },
};

export async function agent(o: SideOptions): Promise<Work> {
  const { world } = o;
  const dir = join(o.dir, `agent-${o.n}`);
  mkdirSync(dir, { recursive: true });
  const transport = withStandard(
    ({ operation, input, key }) => world.call(operation, input, key),
    () => world.now,
  );
  const calls: Json[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (b) => {
      body += b;
    });
    req.on("end", async () => {
      const { operation, input, key } = JSON.parse(body);
      let answer: Json;
      if (operation === "people.ask") {
        if (o.people.includes(input.to)) world.ask(input.to, input.question);
        answer = o.people.includes(input.to)
          ? { sent: true }
          : { error: `there is no ${input.to}: ${o.people.join(", ")}` };
      } else
        answer = await transport({
          operation,
          input,
          key: key ?? randomUUID(),
          signal: new AbortController().signal,
        }).catch((e) => ({ error: (e as Error).message }));
      calls.push({ at: iso(world.now), operation, input, answer });
      writeFileSync(join(dir, "calls.json"), JSON.stringify(calls, null, 1));
      res.end(JSON.stringify(answer));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const mcp = join(dir, "mcp.json");
  writeFileSync(
    mcp,
    JSON.stringify({
      mcpServers: {
        work: {
          command: process.execPath,
          args: [join(process.env.EVALS_DIR!, "harness/bridge.mjs")],
          env: {
            WORLD_URL: `http://127.0.0.1:${(server.address() as Json).port}/`,
            OPERATIONS: o.operations,
            NO_PROXY: "127.0.0.1",
          },
        },
      },
    }),
  );
  const session = randomUUID();
  const before = { usd: 0 };
  let first = true;
  let incoming = [`The event that starts the process:\n${JSON.stringify(o.event, null, 1)}`];
  let ended: string | undefined;
  let wakeAt: number | undefined;
  let idle = 0;
  let stop = new AbortController();
  return {
    async advance() {
      if (wakeAt !== undefined && world.now >= wakeAt) {
        incoming.push("You asked to be woken now; nobody answered.");
        wakeAt = undefined;
      }
      if (ended || !incoming.length) return;
      const prompt = `${first ? `${RULES(o.source, o.people)}\n\n` : ""}It is now ${iso(world.now)} UTC.\n\n${incoming.join("\n\n")}`;
      const args = [
        "--mcp-config",
        mcp,
        "--tools",
        "",
        "--allowedTools",
        "mcp__work",
        ...(first ? ["--session-id", session] : ["--resume", session]),
      ];
      first = false;
      const signal = stop.signal;
      try {
        const { value, text } = await claude(prompt, {
          cwd: dir,
          model: process.env.AGENT_MODEL ?? CLAUDE_TIERS.normal,
          schema: TURN,
          args,
          costs: o.costs,
          before,
          signal,
        });
        incoming = [];
        const v = value ?? JSON.parse(text);
        ended = v.ended || undefined;
        const at = v.wakeAt
          ? Date.parse(
              /Z|[+-]\d\d:?\d\d$/.test(v.wakeAt) ? v.wakeAt : `${v.wakeAt.replace(" ", "T")}Z`,
            )
          : Number.NaN;
        wakeAt = Number.isNaN(at) ? undefined : Math.max(at, world.now + 60_000);
        if (!ended && wakeAt === undefined && ++idle > 3) ended = "stuck";
      } catch (e) {
        if (!signal.aborted) throw e;
      }
    },
    wake: () => (ended ? undefined : wakeAt),
    async reply(r) {
      incoming.push(
        `${r.who} answers: ${r.yes === undefined ? "" : r.yes ? "Yes. " : "No. "}${r.says}`,
      );
    },
    async restart() {
      stop.abort();
      stop = new AbortController();
      incoming = [
        "The computer you work on was restarted while you worked; the last call you made got no answer. Go on from there.",
      ];
    },
    async change() {
      throw new Error("the agent has no version: it reads the description");
    },
    end: () => ended,
    async close() {
      server.closeAllConnections();
      server.close();
    },
  };
}
