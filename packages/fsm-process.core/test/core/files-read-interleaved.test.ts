// Two reads of a handler's files at once each decode their own bytes: a streaming decoder shared
// by both mixed a character cut between two chunks of one file into the other (found with
// statewalker-fsm#227).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { expect, it } from "vitest";
import { filesRunStore, type RunFiles } from "../../src/core/index.ts";
import { engineFor, library, user } from "../helpers.ts";

/** A store whose reads give one byte at a time, each after a turn: two reads interleave. */
function byteByByte(): RunFiles {
  const files = new MemFilesApi();
  return new Proxy(files, {
    get(target, key) {
      const value = Reflect.get(target, key) as unknown;
      if (key !== "read") return typeof value === "function" ? value.bind(target) : value;
      return (path: string, options?: { start?: number; length?: number }) =>
        (async function* () {
          for await (const chunk of target.read(path, options)) {
            for (const byte of chunk) {
              await new Promise((resolve) => setTimeout(resolve, 0));
              yield Uint8Array.of(byte);
            }
          }
        })();
    },
  }) as unknown as RunFiles;
}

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
