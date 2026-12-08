// PROTOTYPE - throwaway. One page, four subscribers, each an A2UI client on its own WebSocket:
// React renderer, CLI text renderer, agent; the inspector shows the frames of all three.
// `?page=2` opens a second set (its React client is `ops-2`, which may see the operator note).

import { createRoot } from "react-dom/client";
import { A2uiClient } from "../client/index.ts";
import { AgentPanel, CliPanel, FrameLog, Inspector } from "./panels/panels.tsx";
import { A2uiSurfaces } from "./react/a2ui-react.tsx";
import { reactCatalog } from "./react/components.tsx";
import { wsEndpoint } from "./ws-endpoint.ts";

const page = new URLSearchParams(location.search).get("page") ?? "1";
const reactId = page === "2" ? "ops-2" : `react-${page}`;
const react = new A2uiClient(reactId);
const cli = new A2uiClient(`cli-${page}`);
const agent = new A2uiClient(`agent-${page}`);
const clients = [react, cli, agent];
const log = new FrameLog(clients);

const top = document.getElementById("top") as HTMLElement;
top.innerHTML = `<b>views-a2ui</b><span class="page">page ${page}</span><span class="hint">A2UI 1.0 clients: ${clients.map((c) => c.clientId).join(" · ")} — one hub on the server, no view objects on this side</span>`;

const mount = (id: string, el: React.ReactNode) =>
  createRoot(document.querySelector(`#${id} .body`) as HTMLElement).render(el);

mount("col-react", <A2uiSurfaces client={react} registry={reactCatalog} />);
mount("col-cli", <CliPanel client={cli} />);
mount("col-agent", <AgentPanel client={agent} />);
mount("col-inspector", <Inspector log={log} />);

for (const c of clients) c.connect(wsEndpoint());
Object.assign(window, { react, cli, agent });
