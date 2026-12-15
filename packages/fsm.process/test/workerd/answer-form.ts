// Answers a run's open form over A2UI (the workerd tests): one helper, so each test answers the
// same way.
import { expect } from "vitest";
import type { Connection } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

const until = async (ready: () => boolean, ms: number) => {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    if (ready()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return ready();
};

/**
 * Answers the open form `id` of run `run`. The engine may still change a request's surface after
 * it appears (its status fields, its filled display): a write against an older version is refused
 * `stale`, and it writes again once it has a newer one than the version that write was made
 * against, which may already have arrived before the refusal did.
 */
export async function answerForm(connection: Connection, run: string, id: string, value: unknown) {
  const client = new ClientStub("tester");
  client.connect(await connection.open(`a2ui:${run}`));
  const found = () => client.surfaceIds().find((s) => s.endsWith(`/${id}`));
  expect(await until(() => found() !== undefined, 10_000)).toBe(true);
  const surface = found() as string;
  let against = client.version(surface);
  let outcome = await client.write(surface, "/answer", { action: "accept", value });
  for (let i = 0; i < 5 && !outcome.accepted && outcome.refusal === "stale"; i++) {
    const seen = against;
    await until(() => client.version(surface) !== seen, 5_000);
    against = client.version(surface);
    outcome = await client.write(surface, "/answer", { action: "accept", value });
  }
  expect(JSON.stringify(outcome)).toContain('"accepted":true');
  client.close();
}
