// Two reads of a handler's files at once each decode their own bytes: a streaming decoder shared
// by both mixed a character cut between two chunks of one file into the other (found with
// statewalker-fsm#227).
import { expect, it } from "vitest";
import { filesRunStore } from "../../src/core/index.ts";
import { byteByByte } from "../byte-by-byte.ts";
import { engineFor, library, user } from "../helpers.ts";

it("two reads at once each get their own file's text", async () => {
  const env = await engineFor(
    library(
      [{ key: "Read", events: { done: "Done." }, outputs: { files: [{ path: "out.txt" }] } }],
      [
        ["", "*", "Read"],
        ["Read", "done", ""],
      ],
      {
        "handlers/main/read.ts": [
          `export async function Read(ctx: any) {`,
          `  await ctx.files.write("a.txt", "éé");`,
          `  await ctx.files.write("b.txt", "€€");`,
          `  const [a, b] = await Promise.all([ctx.files.read("a.txt"), ctx.files.read("b.txt")]);`,
          `  await ctx.files.write("out.txt", a + "|" + b);`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/read.ts": [
          `export const Read = { watch: ["file:/out.txt"], observe: (d: any) =>`,
          `  d.get("file:/out.txt") !== undefined ? "done" : undefined };`,
          ``,
        ].join("\n"),
      },
    ),
    { runStore: filesRunStore(byteByByte()) },
  );
  const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
  await run.finished;
  let out = "";
  const decoder = new TextDecoder();
  for await (const bytes of env.runStore.files.read("/runs/r1/instances/root/data/out.txt")) {
    out += decoder.decode(bytes, { stream: true });
  }
  expect(out + decoder.decode()).toBe("éé|€€");
});
