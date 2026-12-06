// PROTOTYPE product-report process package: everything the generic engine and explorer load.
//   levels    the process configs (L0 → L2), each { root, processes }
//   newWorld  the run's initial data
//   services  the operations port (fake here; a real one would call the backend tools)
//   handlers  actions(services), triggers, ui, intents, autopilot — one map per kind, keyed by state

import { createActions } from "./actions.js";
import { autopilot } from "./autopilot.js";
import { intents } from "./intents.js";
import { LEVELS } from "./models.js";
import { createFakeServices } from "./services/fake-services.js";
import { triggers } from "./triggers.js";
import { describeWorld, renderEnded, ui } from "./ui.js";
import { newWorld } from "./world.js";

export const productReport = {
  title: "Product report process explorer",
  question:
    "Can the report process run as explicit stages, its behaviour loaded as independent handler sets (actions, triggers, UI, autopilot) and inspected with a chart and a debugger that can be added or removed?",
  levels: LEVELS,
  newWorld,
  createServices: createFakeServices,
  handlers: { actions: createActions, triggers, ui, intents, autopilot },
  renderEnded,
  describeWorld,
};
