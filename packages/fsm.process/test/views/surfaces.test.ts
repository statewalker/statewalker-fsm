// Generated surfaces for files and edit-document requests and for every display block kind.
import { describe, expect, it } from "vitest";
import type { InputRequest } from "../../src/core/index.ts";
import { blockData } from "../../src/hitl/index.ts";
import { requestSurfaces } from "../../src/views/index.ts";

const byId = (components: { id: string }[]) => new Map(components.map((c) => [c.id, c]));

const filesRequest: InputRequest = {
  id: "scans",
  kind: "files",
  message: "Upload the scans",
  schema: {
    type: "object",
    properties: {
      files: { type: "array", title: "Files", minItems: 1, maxItems: 2, items: { type: "object" } },
    },
    required: ["files"],
  },
  files: { maxFiles: 2, maxSize: 1000, accept: ["application/pdf"] },
  status: "open",
};

describe("generated surfaces", () => {
  it("a files request offers uploadFile for its draft, with its limits", () => {
    const c = byId(requestSurfaces.request(filesRequest));
    expect(c.get("input_files")).toMatchObject({
      component: "Button",
      action: {
        functionCall: {
          call: "uploadFile",
          args: { field: "/draft/files", maxFiles: 2, maxSize: 1000, accept: ["application/pdf"] },
        },
      },
    });
  });

  it("an offer that takes no decline shows no way to decline", () => {
    const shown = (over: Partial<InputRequest>) => [
      ...byId(requestSurfaces.request({ ...filesRequest, ...over })).keys(),
    ];
    const asked = ["reason", "decline", "declineError"];
    expect(shown({})).toEqual(expect.arrayContaining(asked));
    expect(shown({ declinable: false }).filter((id) => asked.includes(id))).toEqual([]);
    expect(shown({ declinable: false })).toContain("submit");
  });

  it("a files draft holds the staged uploads; the answer names them", () => {
    const property = filesRequest.schema.properties.files;
    const staged = [{ upload: "u1", name: "a.pdf", size: 3, type: "application/pdf" }];
    expect(requestSurfaces.draft.toInput(property, undefined)).toEqual([]);
    expect(requestSurfaces.draft.fromInput(property, [])).toBeUndefined();
    expect(requestSurfaces.draft.fromInput(property, staged)).toEqual([{ upload: "u1" }]);
    expect(requestSurfaces.draft.schema(property)).toMatchObject({ type: "array" });
  });

  it("an edit-document is a long text field over the document", () => {
    const request: InputRequest = {
      id: "doc",
      kind: "edit-document",
      message: "Edit it",
      schema: {
        type: "object",
        properties: { text: { type: "string", title: "Document" } },
        required: ["text"],
      },
      document: { path: "draft.md" },
      default: { text: "# Draft" },
      status: "open",
    };
    expect(byId(requestSurfaces.request(request)).get("input_text")).toMatchObject({
      component: "TextField",
      variant: "longText",
      value: { "@path": "/draft/text" },
    });
  });

  it("blocks show their text; a file block offers openFile on its reference", () => {
    const file = {
      uri: "run:root/data/a.md",
      name: "a.md",
      size: 2048,
      type: "text/markdown",
      hash: "00",
    };
    const blocks = [
      { kind: "markdown" as const, text: "Hi" },
      { kind: "progress" as const, value: 0.25, label: "Reading" },
      { kind: "citation" as const, title: "Policy", quote: "Be kind.", url: "https://x.org" },
      { kind: "file" as const, path: "a.md", file },
    ];
    expect(blockData(blocks).map((b) => b.text)).toEqual([
      "Hi",
      "Reading: 25%",
      "> Be kind.\n\n— [Policy](https://x.org)",
      "a.md (2.0 KiB)",
    ]);
    const c = byId(requestSurfaces.view({ type: "view", state: "S", visit: 1, key: "k", blocks }));
    expect(c.get("block_1")).toMatchObject({
      component: "Text",
      text: { "@path": "/blocks/1/text" },
    });
    expect(c.get("open_3")).toMatchObject({
      component: "Button",
      action: {
        functionCall: { call: "openFile", args: { uri: { "@path": "/blocks/3/file/uri" } } },
      },
    });
  });
});
