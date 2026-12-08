// PROTOTYPE - throwaway. One page, three subscribers, each over its own WebSocket:
//   1. ViewClient (proxy objects) → React registry
//   2. A2uiConnection (messages only) → vanilla A2UI renderer with a custom Map
//   3. JsonViewClient (plain JSON) → inspector
// Open `?page=2` in another window for a second set of subscribers.

import { createRoot } from "react-dom/client";
import { viewTypes } from "../app/types.ts";
import { A2uiConnection, JsonViewClient, ViewClient } from "../views/index.ts";
import { catalog } from "./a2ui/catalog.ts";
import { A2uiRenderer } from "./a2ui/renderer.ts";
import { mountInspector } from "./inspector/inspector.ts";
import { reactRegistry, ViewsHost } from "./react/registry.tsx";
import { wsEndpoint } from "./ws-endpoint.ts";

const page = new URLSearchParams(location.search).get("page") ?? "1";
const body = (id: string) => document.querySelector(`#${id} .body`) as HTMLElement;

const top = document.getElementById("top") as HTMLElement;
top.innerHTML = `<b>views-map</b><span class="page">page ${page}</span><span class="hint">clients: react-${page} · a2ui-${page} · inspector-${page} — one hub on the server</span>`;

// 1. React on proxies
const reactClient = new ViewClient(`react-${page}`, viewTypes).connect(wsEndpoint("a2ui"));
createRoot(body("col-react")).render(<ViewsHost client={reactClient} registry={reactRegistry} />);

// 2. A2UI only
const a2ui = new A2uiConnection(`a2ui-${page}`);
a2ui.connect(wsEndpoint("a2ui"));
new A2uiRenderer(body("col-a2ui"), a2ui, catalog);

// 3. plain JSON
mountInspector(body("col-inspector"), new JsonViewClient(wsEndpoint("json")));

Object.assign(window, { reactClient, a2ui });
