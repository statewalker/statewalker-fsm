// PROTOTYPE - throwaway. The app's view types: each a class (publisher side) plus its A2UI form.
import type { ViewTypes } from "../views/index.ts";
import { FormType } from "./form.ts";
import { MapViewType } from "./map-view.ts";
import { NoteType } from "./note.ts";
import { ResultType } from "./result.ts";

export * from "./form.ts";
export * from "./map-view.ts";
export * from "./note.ts";
export * from "./result.ts";

export const viewTypes: ViewTypes = {
  MapView: MapViewType,
  Form: FormType,
  Result: ResultType,
  Note: NoteType,
};
