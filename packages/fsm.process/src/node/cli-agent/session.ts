// A CLI agent's conversation kept over the calls of a run: agent states whose `agent.session` is the
// same name go on in one conversation (a writer that fixes what a check found, with all it read
// still before it). Its folder, `<sessions>/<run>/<instance>/<name>/`, holds the working directory
// every call uses (`work`) and what the last call left (`session.json`).
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentUsage } from "../../core/index.ts";
import type { SessionArgs } from "./presets.ts";

type Kept = { id: string; calls: number; totals: AgentUsage };

export type CliSession = {
  id: string;
  /** Whether an earlier call opened the conversation. */
  resumed: boolean;
  /** The working directory of every call. */
  work: string;
  /** The call's own usage, of what the CLI reported; keeps the totals for the next call. */
  close(usage: AgentUsage | undefined): Promise<AgentUsage | undefined>;
};

const NAME = /^[A-Za-z0-9][\w.-]*$/;

/** The conversation `name` of an instance; a new one when there is none yet, or when asked (`fresh`). */
export async function openSession(
  root: string,
  source: { run: string; instance: string },
  name: string,
  args: SessionArgs,
  fresh = false,
): Promise<CliSession> {
  if (!NAME.test(name)) throw new Error(`agent.session: "${name}" is not a name`);
  const dir = join(root, encodeURIComponent(source.run), encodeURIComponent(source.instance), name);
  const file = join(dir, "session.json");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  let kept: Kept | undefined;
  if (!fresh) {
    try {
      kept = JSON.parse(await readFile(file, "utf8"));
    } catch {
      // the first call of the conversation
    }
  }
  const id = kept?.id ?? randomUUID();
  return {
    id,
    resumed: kept !== undefined,
    work: join(dir, "work"),
    async close(usage) {
      const totals: AgentUsage = { ...kept?.totals };
      const own: AgentUsage | undefined = usage && { ...usage };
      for (const [key, value] of Object.entries(own ?? {})) {
        if (typeof value !== "number" || !args.cumulative?.(key) || !own) continue;
        const before = totals[key] ?? 0;
        totals[key] = value;
        // a total smaller than the last one is not a total: the CLI counted this call alone
        own[key] = value >= before ? value - before : value;
        if (value < before) totals[key] = before + value;
      }
      const next: Kept = { id, calls: (kept?.calls ?? 0) + 1, totals };
      await writeFile(file, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 });
      return own;
    },
  };
}
