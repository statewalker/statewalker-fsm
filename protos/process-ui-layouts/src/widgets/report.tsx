// PROTOTYPE the report document: the Portable Text document the Assemble step builds, in the
// Portable Text Editor, with Document / Portable Text / Markdown views. Editable only while the
// process waits at Review report; each edit goes back through the `editReport` intent, so the
// delivered markdown is what the user left. Citation annotations open their source.
import {
  defineAnnotation,
  defineDecorator,
  defineSchema,
  defineTextBlock,
  EditorProvider,
  PortableTextEditable,
  useEditor,
} from "@portabletext/editor";
import { EventListenerPlugin, NodePlugin } from "@portabletext/editor/plugins";
import { Bold, Heading1, Heading2, Italic, Pilcrow } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { type Any, store, useProcess } from "@/process/store";
import {
  REPORT_SCHEMA,
  reportMarkdown,
} from "../../../process-explorer/src/product-report/portable-text.js";
import { type CiteTarget, useCite } from "./common";

const schemaDefinition = defineSchema(REPORT_SCHEMA as Any);

// The annotation render cannot take props; the active layout's citation handler is kept here.
const CITE: { open: (c: CiteTarget) => void } = { open: () => {} };

const nodes = [
  defineTextBlock({
    type: "block",
    render: ({ node, attributes, children }: Any) => {
      const Tag = node.style === "h1" || node.style === "h2" ? node.style : "p";
      return <Tag {...attributes}>{children}</Tag>;
    },
  }),
  defineDecorator({ type: "strong", render: ({ children }: Any) => <strong>{children}</strong> }),
  defineDecorator({ type: "em", render: ({ children }: Any) => <em>{children}</em> }),
  defineAnnotation({
    type: "citation",
    render: ({ annotation: a, children }: Any) => (
      <span
        className="pt-cite"
        title={`${a.doc} p.${a.page + 1}: “${a.quote}”`}
        onClick={() => CITE.open({ doc: a.doc, page: a.page, quote: a.quote })}
      >
        {children}
      </span>
    ),
  }),
];

function ReadOnlySync({ readOnly }: { readOnly: boolean }) {
  const editor = useEditor();
  useEffect(() => editor.send({ type: "update readOnly", readOnly }), [editor, readOnly]);
  return null;
}

function Toolbar() {
  const editor = useEditor();
  const send = (event: Any) => {
    editor.send(event);
    editor.send({ type: "focus" });
  };
  const items: [Any, React.ReactNode, string][] = [
    [{ type: "style.toggle", style: "normal" }, <Pilcrow key="p" />, "Paragraph"],
    [{ type: "style.toggle", style: "h1" }, <Heading1 key="h1" />, "Title"],
    [{ type: "style.toggle", style: "h2" }, <Heading2 key="h2" />, "Section"],
    [{ type: "decorator.toggle", decorator: "strong" }, <Bold key="b" />, "Bold"],
    [{ type: "decorator.toggle", decorator: "em" }, <Italic key="i" />, "Italic"],
  ];
  return (
    <div className="sticky top-0 z-10 mb-2 flex gap-1 rounded-md border bg-background/95 p-1 backdrop-blur">
      {items.map(([event, icon, title]) => (
        <Button
          key={title}
          variant="ghost"
          size="icon"
          className="size-7"
          title={title}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => send(event)}
        >
          {icon}
        </Button>
      ))}
    </div>
  );
}

function Editor({ blocks, editable }: { blocks: Any[]; editable: boolean }) {
  return (
    <EditorProvider initialConfig={{ schemaDefinition, initialValue: blocks, readOnly: !editable }}>
      <ReadOnlySync readOnly={!editable} />
      <NodePlugin nodes={nodes} />
      <EventListenerPlugin
        on={(event: Any) => {
          if (event.type === "mutation" && event.value) store.intent("editReport", event.value);
        }}
      />
      {editable && <Toolbar />}
      <PortableTextEditable
        className={cn("pt-doc", editable && "rounded-md ring-1 ring-primary/30 px-3 py-1")}
        spellCheck={editable}
      />
    </EditorProvider>
  );
}

/** The report as a document. `views` adds the Portable Text / Markdown tabs. */
export function ReportDocument({
  views = true,
  className,
}: {
  views?: boolean;
  className?: string;
}) {
  const s = useProcess();
  CITE.open = useCite();
  const r = s.world?.report;
  const [tab, setTab] = useState("document");
  if (!r) return <p className="text-sm text-muted-foreground">The report is not assembled yet.</p>;
  const editable = s.path.at(-1) === "ReviewReport";
  // A new assembly (version) is a new document: remount the editor with it.
  const editor = <Editor key={r.version} blocks={r.blocks} editable={editable} />;
  if (!views) return <div className={className}>{editor}</div>;
  return (
    <Tabs value={tab} onValueChange={setTab} className={className}>
      <div className="flex items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="document">Document</TabsTrigger>
          <TabsTrigger value="structure">Portable Text</TabsTrigger>
          <TabsTrigger value="markdown">Markdown</TabsTrigger>
        </TabsList>
        <span className="text-xs text-muted-foreground">
          v{r.version} · {r.words} words{r.edits ? ` · ${r.edits} edit(s)` : ""} ·{" "}
          {editable ? "editing" : "read-only"}
        </span>
      </div>
      {/* forceMount keeps the editor (selection, history) alive on the other tabs */}
      <TabsContent value="document" forceMount className="data-[state=inactive]:hidden">
        {editor}
      </TabsContent>
      <TabsContent value="structure">
        <pre className="max-h-[60vh] overflow-auto rounded-md bg-muted p-3 font-mono text-xs">
          {JSON.stringify(r.blocks, null, 1)}
        </pre>
      </TabsContent>
      <TabsContent value="markdown">
        <pre className="max-h-[60vh] overflow-auto rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
          {reportMarkdown(r.blocks, s.world.docset)}
        </pre>
      </TabsContent>
    </Tabs>
  );
}
