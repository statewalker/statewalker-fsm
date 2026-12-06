import { describe, expect, it } from "vitest";
import { DEFINITIONS, packageOf } from "@/live/catalog";
import { Execution } from "@/live/execution";
import { ProcessUiBackend } from "@/live/process-ui";
import type { ServerMessage } from "../../process-explorer-a2ui/src/a2ui/protocol.ts";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function execute(id: string) {
  const p = packageOf(id);
  if (!p) throw new Error(id);
  const defs = (DEFINITIONS.find((r) => r.id === id) as (typeof DEFINITIONS)[number]).defs;
  return new Execution({ name: `test-${id}`, ...p, defs, autopilot: false, pace: 0 });
}

/** Every action definition in the components received, by its intent name. */
function intentActions(messages: ServerMessage[]) {
  const found: Record<string, Record<string, unknown>> = {};
  const visit = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (typeof v === "object" && v !== null) {
      const o = v as Record<string, unknown>;
      if (o.name === "intent" && typeof o.context === "object")
        found[String((o.context as { intent: string }).intent)] = o.context as Record<
          string,
          unknown
        >;
      Object.values(o).forEach(visit);
    }
  };
  for (const m of messages) if ("updateComponents" in m) visit(m.updateComponents.components);
  return found;
}

describe("the process UI of an execution", () => {
  it("once the UI layer is activated, sends the focused instance's widgets and performs, and logs, the decision taken in them", async () => {
    const e = execute("def:product-report:L2");
    const { port1, port2 } = new MessageChannel();
    const received: ServerMessage[] = [];
    port2.addEventListener("message", (ev) => received.push(ev.data));
    port2.start();
    const backend = new ProcessUiBackend(e, port1, "ProductReport");
    e.resume();
    await wait(300);
    expect(e.run.snapshots.at(-1)?.paths.ProductReport).toEqual([
      "TemplateGeneration",
      "ReviewTemplate",
    ]);
    expect(received[0]).toMatchObject({ createSurface: { surfaceId: "process-ui" } });
    // the UI layer starts off: no widget yet, until the debugger activates it
    expect(intentActions(received).approveTemplate).toBeUndefined();
    e.setUi(true);
    await wait(100);

    const approve = intentActions(received).approveTemplate;
    expect(approve?.mount).toBeTruthy();
    port2.postMessage({ action: { surfaceId: "process-ui", name: "intent", context: approve } });
    await wait(300);
    expect(e.lines.some((l) => l.type === "action" && l.intent?.name === "approveTemplate")).toBe(
      true,
    );
    expect(
      e.run.steps.some((s) => s.instance === "ProductReport" && s.event === "templateApproved"),
    ).toBe(true);

    backend.dispose();
    e.stop();
    port1.close();
  });
});
