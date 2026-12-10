// An edit-document request opens with its document's text; the answer is the edited text.
import { describe, expect, it } from "vitest";
import type { AccessPolicy } from "../../src/core/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const everyone: AccessPolicy = { can: () => true, hasRole: () => false };

describe("edit-document", () => {
  it("opens with the document's text and hands the edited text to the state", async () => {
    const files = library(
      [
        {
          key: "Edit",
          events: { done: "Edited." },
          outputs: { files: [{ path: "draft.md" }] },
          asks: { doc: { kind: "edit-document", message: "Edit the draft", path: "draft.md" } },
        },
      ],
      [
        ["", "*", "Edit"],
        ["Edit", "done", ""],
      ],
      {
        "handlers/main/edit.ts": [
          `export async function Edit(ctx: any) {`,
          `  await ctx.files.write("draft.md", "# Draft");`,
          `  const answer = await ctx.ask("doc");`,
          `  await ctx.files.write("draft.md", answer.value.text);`,
          `}`,
          ``,
        ].join("\n"),
        // Armed once the handler finished: the edited text is written.
        "triggers/edit.ts": `export const Edit = { watch: [], observe: () => "done" };\n`,
      },
    );
    const { engine, hash } = await engineFor(files, { policy: everyone });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    await until(() => (data?.list().length ?? 0) === 1);
    const record = data?.list()[0].record;
    expect(record).toMatchObject({
      type: "request",
      request: {
        kind: "edit-document",
        document: { path: "draft.md" },
        default: { text: "# Draft" },
      },
    });
    const at = { instance: "root", state: "Edit", key: "doc" };
    expect(await data?.answer(at, { action: "accept", value: { text: "# Final" } }, user)).toEqual({
      accepted: true,
    });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });
});
