// An A2UI view: each open envelope becomes a surface whose components are generated from the
// request's JSON Schema; an A2UI action on it becomes the answer. Closing sends deleteSurface.
import type { Commands } from "@statewalker/shared-commands";
import { observeRequests } from "./observe.ts";
import { type ClientAction, type Component, isBinding, type ServerMessage } from "./protocol.ts";
import type { Answerer, AnswerResult, FieldSchema, RequestEnvelope } from "./requests.ts";

export const surfaceIdOf = (env: RequestEnvelope) => `surface:${env.id}`;

function fieldComponent(key: string, f: FieldSchema, required: boolean): Component {
  const label = `${f.title ?? key}${required ? " *" : ""}`;
  const value = { path: `/answer/${key}` };
  if (f.enum)
    return {
      id: `field-${key}`,
      component: "ChoicePicker",
      label,
      variant: "mutuallyExclusive",
      options: f.enum.map((v) => ({ label: v, value: v })),
      value,
    };
  return {
    id: `field-${key}`,
    component: "TextField",
    label,
    value,
    variant: f.type === "number" ? "number" : "shortText",
    ...(f.format ? { checks: [{ format: f.format }] } : {}),
  };
}

/** The messages that put one envelope on screen. */
export function surfaceMessages(env: RequestEnvelope): ServerMessage[] {
  const surfaceId = surfaceIdOf(env);
  const components: Component[] = [
    { id: "root", component: "Column", children: [] as string[] },
    { id: "title", component: "Text", text: env.title, variant: "h2" },
  ];
  const children = components[0].children as string[];
  children.push("title");
  const add = (c: Component) => {
    components.push(c);
    children.push(c.id);
  };
  const messages: ServerMessage[] = [
    {
      createSurface: {
        surfaceId,
        slot: env.kind === "display" ? "info" : "main",
        title: env.title,
      },
    },
  ];
  if (env.kind === "display") {
    add({ id: "body", component: "Text", text: env.markdown ?? "" });
    messages.push({ updateComponents: { surfaceId, components } });
    return messages;
  }
  if (env.addressedTo)
    add({
      id: "for",
      component: "Text",
      text: `For: ${env.addressedTo.map((a) => a.kind).join(", ")}`,
    });
  const required = new Set(env.schema?.required ?? []);
  const defaults: Record<string, unknown> = {};
  for (const [key, f] of Object.entries(env.schema?.properties ?? {})) {
    add(fieldComponent(key, f, required.has(key)));
    if (f.default !== undefined) defaults[key] = f.default;
  }
  components.push({ id: "submit-label", component: "Text", text: "Submit" });
  add({
    id: "submit",
    component: "Button",
    child: "submit-label",
    action: { name: "submit", context: { answer: { path: "/answer" } } },
  });
  messages.push(
    { updateComponents: { surfaceId, components } },
    { updateDataModel: { surfaceId, path: "/answer", value: defaults } },
  );
  return messages;
}

export interface Surface {
  title?: string;
  components: Component[];
  data: Record<string, unknown>;
}

export class A2uiView {
  /** Every message sent to the A2UI renderer, in order. */
  readonly messages: ServerMessage[] = [];
  /** The renderer's state: what is on screen now. */
  readonly surfaces = new Map<string, Surface>();
  readonly errors: string[] = [];
  private requests = new Map<string, RequestEnvelope>();
  private port?: Awaited<ReturnType<typeof observeRequests>>;

  private constructor(readonly me: Answerer) {}

  static async attach(commands: Commands, me: Answerer) {
    const view = new A2uiView(me);
    view.port = await observeRequests(commands, {
      opened: (env) => {
        view.requests.set(surfaceIdOf(env), env);
        for (const m of surfaceMessages(env)) view.send(m);
      },
      closed: ({ id }) => {
        const surfaceId = `surface:${id}`;
        if (view.requests.delete(surfaceId)) view.send({ deleteSurface: { surfaceId } });
      },
    });
    return view;
  }

  private send(m: ServerMessage) {
    this.messages.push(m);
    if ("createSurface" in m)
      this.surfaces.set(m.createSurface.surfaceId, {
        title: m.createSurface.title,
        components: [],
        data: {},
      });
    else if ("updateComponents" in m) {
      const s = this.surfaces.get(m.updateComponents.surfaceId);
      s?.components.push(...m.updateComponents.components);
    } else if ("updateDataModel" in m) {
      const s = this.surfaces.get(m.updateDataModel.surfaceId);
      if (s)
        s.data[m.updateDataModel.path.replace(/^\//, "")] = structuredClone(
          m.updateDataModel.value,
        );
    } else this.surfaces.delete(m.deleteSurface.surfaceId);
  }

  /** The renderer's state as text, to compare views. */
  render(): string {
    return JSON.stringify([...this.surfaces.entries()], null, 1);
  }

  /** An A2UI action from the client: `submit` turns its context's answer into the answer. */
  async handleAction({ action }: ClientAction): Promise<AnswerResult> {
    const env = this.requests.get(action.surfaceId);
    const requestId = env?.id ?? action.surfaceId.replace(/^surface:/, "");
    const result =
      action.name === "submit" && this.port
        ? await this.port.answer({
            requestId,
            content: (action.context.answer ?? {}) as Record<string, unknown>,
            by: this.me,
          })
        : ({ accepted: false, reason: `unknown action ${action.name}` } as const);
    if (!result.accepted) this.errors.push(`${action.surfaceId}: ${result.reason}`);
    return result;
  }

  dispose() {
    this.port?.dispose();
  }
}

/**
 * What an A2UI client does when a button is used: edits the data model, then sends the
 * button's action with its context's bindings read from the model.
 */
export function clientAction(
  surfaceId: string,
  surface: Surface,
  buttonId: string,
  edits: Record<string, unknown>,
): ClientAction {
  const data = structuredClone(surface.data) as Record<string, Record<string, unknown>>;
  data.answer = { ...data.answer, ...edits };
  const button = surface.components.find((c) => c.id === buttonId);
  const def = button?.action as { name: string; context?: Record<string, unknown> };
  const context: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(def.context ?? {}))
    context[k] = isBinding(v) ? data[v.path.replace(/^\//, "")] : v;
  return { action: { surfaceId, name: def.name, sourceComponentId: buttonId, context } };
}
