// The pages run lib/machines.ts; the examples are the reference. They must not drift apart.
import { describe, expect, it } from "vitest";
import { trafficLight } from "../../packages/fsm/examples/01-traffic-light.ts";
import { wizard } from "../../packages/fsm/examples/02-signup-wizard.ts";
import { csvLine } from "../../packages/fsm/examples/03-csv-parser.ts";
import { client } from "../../packages/fsm/examples/04-async-reconnect.ts";
import { checkout } from "../../packages/fsm/examples/05-pause-and-resume.ts";
import { orderWorkflow } from "../../packages/fsm/examples/06-async-order-workflow.ts";
import { turnstile } from "../../packages/fsm/examples/07-one-machine-two-engines.ts";
import * as site from "./machines.ts";

describe("site/lib/machines.ts", () => {
  it.each([
    ["trafficLight", site.trafficLight, trafficLight],
    ["wizard", site.wizard, wizard],
    ["csvLine", site.csvLine, csvLine],
    ["client", site.client, client],
    ["checkout", site.checkout, checkout],
    ["orderWorkflow", site.orderWorkflow, orderWorkflow],
    ["turnstile", site.turnstile, turnstile],
  ] as const)("%s is the example's configuration", (_name, shown, example) => {
    expect(shown).toEqual(example);
  });
});
