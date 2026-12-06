// PROTOTYPE entry: four layouts of the same live process on one page, switched by ?variant=.
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./index.css";
import { applyView, PrototypeSwitcher, readView, type View } from "./prototype-switcher";
import * as chat from "./variants/chat-layout";
import * as document_ from "./variants/document-layout";
import * as graph from "./variants/graph-layout";
import * as process_ from "./variants/process-layout";

const VARIANTS = [
  { key: "chat", name: chat.name, Layout: chat.ChatLayout },
  { key: "document", name: document_.name, Layout: document_.DocumentLayout },
  { key: "process", name: process_.name, Layout: process_.ProcessLayout },
  { key: "graph", name: graph.name, Layout: graph.GraphLayout },
];

function App() {
  const [view, setView] = useState<View>(() => readView(VARIANTS.map((v) => v.key)));
  useEffect(() => applyView(view), [view]);
  const { Layout } = VARIANTS.find((v) => v.key === view.variant) ?? VARIANTS[0];
  return (
    <TooltipProvider>
      <div className="h-dvh overflow-hidden">
        <Layout />
      </div>
      <PrototypeSwitcher variants={VARIANTS} view={view} setView={setView} />
    </TooltipProvider>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
