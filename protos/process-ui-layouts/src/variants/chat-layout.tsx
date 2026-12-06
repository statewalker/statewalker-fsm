// PROTOTYPE variant A — chat-centred. The conversation is the interface: each stage, worker wave,
// user stop and the report arrive as generative UI in the thread, and the user answers stops
// inline or by typing. Bigger things (full report, a cited page, one worker) open in a side sheet.
import { FileText, ScrollText } from "lucide-react";
import { useState } from "react";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { type Any, store, useProcess } from "@/process/store";
import { ChatWelcome, ProcessChatProvider } from "@/chat/process-chat";
import { CiteContext } from "@/widgets/common";
import { DocumentViewer, PartView } from "@/widgets/data";
import { StageStepper } from "@/widgets/process";
import { ReportDocument } from "@/widgets/report";

type Panel = { kind: "report" } | { kind: "source" } | { kind: "worker"; run: Any } | undefined;

export const name = "Chat-centred";

export function ChatLayout() {
  const s = useProcess();
  const [panel, setPanel] = useState<Panel>();
  const cite = (c: { doc: string; page: number; quote: string }) => {
    store.intent("focus", c.doc, c.page, c.quote);
    setPanel({ kind: "source" });
  };
  return (
    <CiteContext.Provider value={cite}>
      <ProcessChatProvider
        actions={{
          openReport: () => setPanel({ kind: "report" }),
          openWorker: (run) => setPanel({ kind: "worker", run }),
        }}
      >
        <div className="flex h-full flex-col">
          <header className="flex items-center gap-4 border-b px-4 py-2">
            <span className="text-sm font-semibold whitespace-nowrap">Product report</span>
            <StageStepper className="min-w-0 flex-1 justify-center overflow-x-auto" />
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                disabled={!s.world?.docset?.length}
                onClick={() => setPanel({ kind: "source" })}
              >
                <FileText /> Sources
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!s.world?.report}
                onClick={() => setPanel({ kind: "report" })}
              >
                <ScrollText /> Report
              </Button>
            </div>
          </header>
          <div className="min-h-0 flex-1 pb-14">
            <Thread components={{ Welcome: ChatWelcome }} />
          </div>
        </div>
        <Sheet open={Boolean(panel)} onOpenChange={(o) => !o && setPanel(undefined)}>
          <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
            <SheetHeader>
              <SheetTitle>
                {panel?.kind === "report"
                  ? "Report"
                  : panel?.kind === "worker"
                    ? panel.run.label
                    : "Sources"}
              </SheetTitle>
              <SheetDescription>
                {panel?.kind === "source"
                  ? "The cited page, quote highlighted."
                  : panel?.kind === "report"
                    ? "Editable while the process waits at Review report."
                    : "One parallel worker."}
              </SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-6">
              {panel?.kind === "report" && <ReportDocument />}
              {panel?.kind === "source" && <DocumentViewer />}
              {panel?.kind === "worker" &&
                (panel.run.item?.facts ? (
                  <PartView run={panel.run} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {panel.run.status} · {panel.run.stateLabel(panel.run.leaf?.key)}
                  </p>
                ))}
            </div>
          </SheetContent>
        </Sheet>
      </ProcessChatProvider>
    </CiteContext.Provider>
  );
}
