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
          outputs: { files: [{ path: "draft.md" }], variables: [{ name: "text" }] },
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
          `  ctx.form("doc");`,
          `}`,
          ``,
        ].join("\n"),
        // The edited text comes back as the answer; the trigger hands it to the state.
        "triggers/edit.ts": [
          `export const Edit = { watch: ["form:doc"], observe: (d: any) => {`,
          `  const f = d.get("form:doc");`,
          `  return f?.status === "answered" ? { event: "done", assign: { text: f.answer.value.text } } : undefined;`,
          `} };`,
          ``,
        ].join("\n"),
      },
    );
    const { engine, hash } = await engineFor(files, { policy: everyone });
    // The form is written at once; its document's text is filled in before it is published.
    const opened: unknown[] = [];
    engine.bus.on("state.data", (e) => {
      if (e.change === "opened") opened.push(e.record);
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    await until(() => opened.length === 1);
    expect(opened[0]).toEqual(data?.list()[0].record);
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
    expect(run.snapshot()[0].variables.text).toBe("# Final");
  });
});
