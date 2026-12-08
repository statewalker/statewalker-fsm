// PROTOTYPE - throwaway. What was submitted, and "New". Display data bound through the basic
// catalog's `formatString`.

import { defineViewType, ui, ViewObject } from "../views/index.ts";

export class Result extends ViewObject {
  override type = "Result";

  constructor(id: string) {
    super(id);
    this.title = "Submitted";
    this.addAction("new", "New");
  }
}

/** A2UI's formatString, written `{/path}` here (A2UI's form puts a dollar sign before the brace, which lint takes for a
 * misplaced JavaScript template). */
const format = (template: string) => ({
  "@call": "formatString",
  args: { value: template.replace(/\{\//g, "${/") },
});
const line = (id: string, template: string) => ui.text(id, format(template));

export const ResultType = defineViewType<Result>({
  type: "Result",
  create: (id) => new Result(id),
  a2ui: {
    fields: {},
    data: (r) => ({ ...r.data }),
    components: (r) => [
      ui.card("root", "body"),
      ui.column("body", ["title", "name", "description", "where", "by", "actions"]),
      ui.text("title", `## ${r.title}`),
      line("name", "**{/name}**"),
      line("description", "{/description}"),
      line("where", "at {/lat}, {/lng}"),
      ui.text("by", format("submitted by {/submittedBy}"), {
        variant: "caption",
      }),
      ui.row("actions", ["new"]),
      ...ui.button("new", r.actions.new.label, "new", { primary: true }),
    ],
  },
});
