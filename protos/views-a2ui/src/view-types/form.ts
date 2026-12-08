// PROTOTYPE - throwaway. A place to describe: drafts people (and agents) fill, Submit and Reset
// view. Its A2UI form turns each field's schema into TextField `checks`, which is all an agent
// needs to know what to answer.

import { defineViewType, ui, ViewObject } from "../views/index.ts";

export class Form extends ViewObject {
  override type = "Form";

  constructor(id: string) {
    super(id);
    this.title = "Describe a place";
    this.addField("name", { title: "Name", type: "string", maxLength: 60 }, "");
    this.addField("description", { title: "Description", type: "string" }, "");
    this.addField("lat", { title: "Latitude", type: "number", minimum: -90, maximum: 90 }, "");
    this.addField("lng", { title: "Longitude", type: "number", minimum: -180, maximum: 180 }, "");
    this.addAction("submit", "Submit");
    this.addAction("reset", "Reset view");
  }
}

/** Fields the form cannot be submitted without (the app's submit handler enforces them). */
export const REQUIRED = new Set(["name", "lat", "lng"]);

export const FormType = defineViewType<Form>({
  type: "Form",
  create: (id) => new Form(id),
  a2ui: {
    fields: { "/name": "name", "/description": "description", "/lat": "lat", "/lng": "lng" },
    components: (form) => {
      const field = (name: string, opts: { long?: boolean; placeholder?: string } = {}) => {
        const f = form.fields[name];
        return ui.textField(name, `/${name}`, f.label, f.schema, {
          required: REQUIRED.has(name),
          ...opts,
        });
      };
      return [
        ui.card("root", "body"),
        ui.column("body", ["title", "name", "description", "coords", "actions", "submitStatus"]),
        ui.text("title", `## ${form.title}`),
        field("name", { placeholder: "What is this place?" }),
        field("description", { long: true }),
        ui.row("coords", ["lat", "lng"]),
        field("lat", { placeholder: "pick on the map" }),
        field("lng", { placeholder: "pick on the map" }),
        ui.row("actions", ["submit", "reset"]),
        ...ui.button("submit", form.actions.submit.label, "submit", { primary: true }),
        ...ui.button("reset", form.actions.reset.label, "reset"),
        ui.notice("submitStatus", "/meta/actions/submit/error"),
      ];
    },
  },
});
