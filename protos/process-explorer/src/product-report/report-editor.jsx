// PROTOTYPE the report document in the Portable Text Editor (browser only, React). A page "host":
// the explorer gives it an element once and calls render({ world, mount, intent }) on every
// re-render; the React root survives the page replacing the HTML around it.
//
// Three views of one document: the editor itself, its Portable Text structure (JSON), and the
// markdown the Deliver step will write. Editable only at the Review report stop; every edit goes
// back to the world through the `editReport` intent, so delivery writes what the user left.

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
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { REPORT_SCHEMA, reportMarkdown } from "./portable-text.js";

const schemaDefinition = defineSchema(REPORT_SCHEMA);
const EDIT_STATE = "ReviewReport";

// Registrations live at module scope: a fresh array per render would re-register on every keystroke.
const nodes = [
  defineTextBlock({
    type: "block",
    render: ({ node, attributes, children }) => {
      const Tag = node.style === "h1" || node.style === "h2" ? node.style : "p";
      return <Tag {...attributes}>{children}</Tag>;
    },
  }),
  defineDecorator({ type: "strong", render: ({ children }) => <strong>{children}</strong> }),
  defineDecorator({ type: "em", render: ({ children }) => <em>{children}</em> }),
  defineAnnotation({
    type: "citation",
    // The explorer's click router handles data-act="intent": a click opens the page in the viewer
    // (no data-mount: `focus` only edits the world, so the page calls it directly).
    render: ({ annotation: a, children }) => (
      <span
        className="pt-cite"
        title={`${a.doc} p.${a.page + 1}: "${a.quote}"`}
        data-act="intent"
        data-intent="focus"
        data-args={JSON.stringify([a.doc, a.page, a.quote])}
      >
        {children}
      </span>
    ),
  }),
];

function ReadOnlySync({ readOnly }) {
  const editor = useEditor();
  useEffect(() => editor.send({ type: "update readOnly", readOnly }), [editor, readOnly]);
  return null;
}

function Toolbar() {
  const editor = useEditor();
  const send = (event) => {
    editor.send(event);
    editor.send({ type: "focus" });
  };
  return (
    <div className="pt-toolbar">
      {[
        ["normal", "¶"],
        ["h1", "H1"],
        ["h2", "H2"],
      ].map(([style, label]) => (
        <button
          key={style}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => send({ type: "style.toggle", style })}
        >
          {label}
        </button>
      ))}
      {[
        ["strong", "B"],
        ["em", "I"],
      ].map(([decorator, label]) => (
        <button
          key={decorator}
          type="button"
          className={decorator}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => send({ type: "decorator.toggle", decorator })}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function ReportDocument({ blocks, editable, docset, onEdit }) {
  const [value, setValue] = useState(blocks);
  const [tab, setTab] = useState("document");
  const tabs = [
    ["document", "Document"],
    ["structure", "Portable Text"],
    ["markdown", "Markdown"],
  ];
  return (
    <div className="pt-report">
      <div className="pt-tabs">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "on" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
        <span className="pt-mode">
          {editable ? "editing — changes go into the delivered file" : "read-only"}
        </span>
      </div>
      {/* The editor stays mounted on every tab so its selection and history survive. */}
      <div hidden={tab !== "document"}>
        <EditorProvider
          initialConfig={{ schemaDefinition, initialValue: blocks, readOnly: !editable }}
        >
          <ReadOnlySync readOnly={!editable} />
          <NodePlugin nodes={nodes} />
          <EventListenerPlugin
            on={(event) => {
              if (event.type !== "mutation" || !event.value) return;
              setValue(event.value);
              onEdit(event.value);
            }}
          />
          {editable && <Toolbar />}
          <PortableTextEditable className="pt-doc" spellCheck={editable} />
        </EditorProvider>
      </div>
      {tab === "structure" && <pre className="pt-json">{JSON.stringify(value, null, 1)}</pre>}
      {tab === "markdown" && <pre className="md">{reportMarkdown(value, docset)}</pre>}
    </div>
  );
}

/** The page host: one React root per placeholder, re-rendered with the world on every page render. */
export function reportEditorHost(el) {
  const root = createRoot(el);
  return {
    render({ world, mount, intent }) {
      const r = world.report;
      if (!r) return root.render(null);
      const editable = mount?.run?.leaf?.key === EDIT_STATE;
      // A new assembly (version) is a new document: remount the editor with it.
      root.render(
        <ReportDocument
          key={r.version}
          blocks={r.blocks}
          editable={editable}
          docset={world.docset}
          onEdit={(blocks) => intent("editReport", blocks)}
        />,
      );
    },
    destroy: () => root.unmount(),
  };
}
