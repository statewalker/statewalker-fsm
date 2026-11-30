// PROTOTYPE product-report process package: everything process-specific the engine and the explorer
// load. Nothing here imports React or the debugger; the widgets are A2UI component trees.
//   levels    the process configs (L0 → L2), each { root, processes }
//   newWorld  the run's initial data
//   services  the operations port (fake here; a real one would call the backend tools)
//   handlers  actions(services), triggers, intents, autopilot, ui, layouts — one map per kind, keyed by state

import type { ProcessPackage } from "@/core/engine/types";
import { createActions } from "./handlers/actions";
import { autopilot } from "./handlers/autopilot";
import { intents } from "./handlers/intents";
import { triggers } from "./handlers/triggers";
import { LEVELS } from "./models";
import { createFakeServices } from "./services/fake-services";
import { describeWorld, endedWidgets, layouts, widgets } from "./ui/widgets";
import { newWorld } from "./world";

export const productReport: ProcessPackage = {
  title: "Product report process explorer",
  question:
    "Can the report process run as explicit stages, its behaviour loaded as independent handler sets (actions, triggers, UI, autopilot) and inspected with a chart and a debugger that can be added or removed?",
  levels: LEVELS,
  newWorld,
  createServices: createFakeServices,
  handlers: { actions: createActions, triggers, intents, autopilot, ui: widgets, layouts },
  endedWidgets,
  describeWorld,
};
