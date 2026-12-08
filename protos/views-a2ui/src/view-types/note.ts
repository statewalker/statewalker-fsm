// PROTOTYPE - throwaway. A display-only object (data, no fields): the app publishes an operator
// note that its access policy shows to some subscribers only.

import { bind, defineViewType, ui, ViewObject } from "../views/index.ts";

export class Note extends ViewObject {
  override type = "Note";

  constructor(id: string, title = "Note", text = "") {
    super(id);
    this.title = title;
    this.data = { text };
  }
}

export const NoteType = defineViewType<Note>({
  type: "Note",
  create: (id) => new Note(id),
  a2ui: {
    fields: {},
    data: (n) => ({ text: n.data.text }),
    components: (n) => [
      ui.card("root", "body"),
      ui.column("body", ["title", "text"]),
      ui.text("title", `## ${n.title}`),
      ui.text("text", bind("/text"), { variant: "caption" }),
    ],
  },
});
