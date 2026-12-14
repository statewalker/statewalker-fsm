// Test support for the hitl module: clients over real MessageChannels, every frame checked
// against @a2ui/web_core's v1_0 schemas, and each client's surfaces fed to a web_core
// MessageProcessor with strict validation (it refuses a surface it cannot render).
import {
  type Catalog,
  type ComponentApi,
  MessageProcessor,
  STRICT_VALIDATION,
} from "@a2ui/web_core";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import {
  ActionMessageSchema,
  AgentToRendererMessageSchema,
  CallAgentFunctionMessageSchema,
} from "@a2ui/web_core/v1_0";
import type { Actor } from "../../src/core/index.ts";
import type { StateViews } from "../../src/hitl/index.ts";
import { ClientStub, VIEWS_CATALOG_ID } from "../../src/view-objects/index.ts";

/** Why a frame does not fit web_core's schemas; undefined when it does (`hello` is ours). */
export function frameProblem(direction: "in" | "out", frame: unknown): string | undefined {
  const f = frame as Record<string, unknown>;
  if ("hello" in f) return undefined;
  const schema =
    direction === "in"
      ? AgentToRendererMessageSchema
      : "action" in f
        ? ActionMessageSchema
        : CallAgentFunctionMessageSchema;
  const parsed = schema.safeParse(f);
  return parsed.success ? undefined : `${JSON.stringify(f)}\n${parsed.error.message}`;
}

/** The views catalog as web_core knows it: the basic catalog's components and functions the
 * engine's surfaces use, under the views catalog id. */
const viewsCatalog: Catalog<ComponentApi> = (
  basicCatalog as unknown as Catalog<ComponentApi>
).derive({
  catalogId: VIEWS_CATALOG_ID,
  components: ["Text", "Column", "Row", "Card", "Button", "TextField", "ChoicePicker", "CheckBox"],
  functions: ["required", "numeric", "length", "formatString"],
});

export { renderer };

/** A renderer stand-in: web_core's processor, strictly validated; it collects what it refuses. */
function renderer(problems: string[]) {
  const processor = new MessageProcessor([viewsCatalog], () => {}, {
    validationConfig: STRICT_VALIDATION,
    errorHandler: (e: unknown) => problems.push(`web_core: ${String(e)}`),
  });
  return (frame: unknown) => {
    for (const e of processor.processMessagesWithErrors([frame as never])) {
      problems.push(`web_core refused ${JSON.stringify(frame)}: ${JSON.stringify(e)}`);
    }
  };
}

export type Connected = {
  client: ClientStub;
  problems: string[];
  close(): void;
};

/** Connects `actor` to a run's views over a fresh MessageChannel; frames are checked as they go. */
export async function connect(
  views: StateViews,
  run: string,
  actor: Actor,
  clientId = `${actor.id}-client`,
): Promise<Connected> {
  const { port1, port2 } = new MessageChannel();
  const problems: string[] = [];
  const render = renderer(problems);
  const client = new ClientStub(clientId);
  client.onFrame((direction, frame) => {
    const problem = frameProblem(direction, frame);
    if (problem) problems.push(problem);
    if (direction === "in") render(frame);
  });
  const stop = await views.connect(run, actor, port1);
  client.connect(port2);
  return {
    client,
    problems,
    close() {
      stop();
      client.close();
      port1.close();
      port2.close();
    },
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

export async function eventually(condition: () => boolean, what = "condition") {
  for (let i = 0; i < 400 && !condition(); i++) await tick();
  if (!condition()) throw new Error(`timed out waiting for ${what}`);
}
