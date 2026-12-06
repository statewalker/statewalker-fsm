// PROTOTYPE the editable Document: the Portable Text Editor (@portabletext/editor) with a shadcn
// toolbar and theme typography. It edits what the catalog's Document promises (h1/h2/normal,
// strong/em, `citation` annotations) and reports the whole document after each pause in typing.
// The editor owns the text while mounted: new `blocks` from the backend (its echo of our edits) are
// ignored; a new `revision` remounts it with them.
// biome-ignore-all lint/suspicious/noExplicitAny: Portable Text blocks are open JSON

import {
  defineAnnotation,
  defineDecorator,
  defineSchema,
  defineTextBlock,
  EditorProvider,
  PortableTextEditable,
  useEditor,
  useEditorSelector,
} from "@portabletext/editor";
import { EventListenerPlugin, NodePlugin } from "@portabletext/editor/plugins";
import { isActiveDecorator, isActiveStyle } from "@portabletext/editor/selectors";
import { Bold, Heading1, Heading2, Italic, Pilcrow } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type Cite = [string, number, string];

const schemaDefinition = defineSchema({
  decorators: [{ name: "strong" }, { name: "em" }],
  styles: [{ name: "normal" }, { name: "h1" }, { name: "h2" }],
  annotations: [
    {
      name: "citation",
      fields: [
        { name: "doc", type: "string" },
        { name: "page", type: "number" },
        { name: "quote", type: "string" },
      ],
    },
  ],
  lists: [],
  inlineObjects: [],
  blockObjects: [],
});

/** Built once per editor: a fresh array per render would re-register the nodes on every keystroke. */
function nodesFor(onCite: (c: Cite) => void) {
  return [
    defineTextBlock({
      type: "block",
      render: ({ node, attributes, children }: any) =>
        node.style === "h1" ? (
          <h1 {...attributes} className="mt-1 mb-3 text-xl font-bold tracking-tight">
            {children}
          </h1>
        ) : node.style === "h2" ? (
          <h2 {...attributes} className="mt-4 mb-1 text-base font-semibold">
            {children}
          </h2>
        ) : (
          <p {...attributes} className="mb-2">
            {children}
          </p>
        ),
    }),
    defineDecorator({ type: "strong", render: ({ children }: any) => <strong>{children}</strong> }),
    defineDecorator({ type: "em", render: ({ children }: any) => <em>{children}</em> }),
    defineAnnotation({
      type: "citation",
      render: ({ annotation: a, children }: any) => (
        <Tooltip>
          <TooltipTrigger asChild>
            {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: text inside an editable; the viewer is reachable from the read-only view */}
            <span
              onClick={() => onCite([a.doc, a.page, a.quote])}
              className="rounded-sm border-b border-dotted border-primary bg-primary/10"
            >
              {children}
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            {a.doc} p.{a.page + 1}: “{a.quote}”
          </TooltipContent>
        </Tooltip>
      ),
    }),
  ];
}

const STYLES: Array<[string, string, ComponentType<{ className?: string }>]> = [
  ["normal", "Paragraph", Pilcrow],
  ["h1", "Title", Heading1],
  ["h2", "Section heading", Heading2],
];
const DECORATORS: Array<[string, string, ComponentType<{ className?: string }>]> = [
  ["strong", "Bold", Bold],
  ["em", "Italic", Italic],
];

function ToolbarToggle({
  label,
  Icon,
  pressed,
  onPress,
}: {
  label: string;
  Icon: ComponentType<{ className?: string }>;
  pressed: boolean;
  onPress: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Toggle
          size="sm"
          aria-label={label}
          pressed={pressed}
          onMouseDown={(e) => e.preventDefault()}
          onPressedChange={onPress}
        >
          <Icon />
        </Toggle>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function Toolbar() {
  const editor = useEditor();
  const styleOn = {
    normal: useEditorSelector(editor, isActiveStyle("normal")),
    h1: useEditorSelector(editor, isActiveStyle("h1")),
    h2: useEditorSelector(editor, isActiveStyle("h2")),
  } as Record<string, boolean>;
  const decoratorOn = {
    strong: useEditorSelector(editor, isActiveDecorator("strong")),
    em: useEditorSelector(editor, isActiveDecorator("em")),
  } as Record<string, boolean>;
  const send = (event: any) => {
    editor.send(event);
    editor.send({ type: "focus" });
  };
  return (
    <div className="flex items-center gap-0.5 border-b px-1 py-1">
      {STYLES.map(([s, label, Icon]) => (
        <ToolbarToggle
          key={s}
          label={label}
          Icon={Icon}
          pressed={styleOn[s]}
          onPress={() => send({ type: "style.toggle", style: s })}
        />
      ))}
      <span className="mx-1 h-5 w-px bg-border" />
      {DECORATORS.map(([d, label, Icon]) => (
        <ToolbarToggle
          key={d}
          label={label}
          Icon={Icon}
          pressed={decoratorOn[d]}
          onPress={() => send({ type: "decorator.toggle", decorator: d })}
        />
      ))}
      <span className="ml-auto pr-1 text-xs text-muted-foreground">
        editing: the delivered file is what you leave here
      </span>
    </div>
  );
}

const PAUSE_MS = 400;

export function DocumentEditor({
  blocks,
  onEdit,
  onCite,
}: {
  blocks: any[];
  onEdit: (blocks: any[]) => void;
  onCite: (c: Cite) => void;
}) {
  const cite = useRef(onCite);
  const [nodes] = useState(() => nodesFor((c) => cite.current(c)));
  const edit = useRef(onEdit);
  cite.current = onCite;
  edit.current = onEdit;
  const pending = useRef<{ timer?: ReturnType<typeof setTimeout>; value?: any[] }>({});
  const flush = () => {
    const p = pending.current;
    clearTimeout(p.timer);
    if (p.value) edit.current(p.value);
    p.value = undefined;
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: flush reads refs only
  useEffect(() => flush, []);
  return (
    <div className="rounded-md border bg-card">
      <EditorProvider initialConfig={{ schemaDefinition, initialValue: blocks }}>
        <NodePlugin nodes={nodes} />
        <EventListenerPlugin
          on={(event: any) => {
            if (event.type !== "mutation" || !event.value) return;
            const p = pending.current;
            p.value = event.value;
            clearTimeout(p.timer);
            p.timer = setTimeout(flush, PAUSE_MS);
          }}
        />
        <Toolbar />
        <PortableTextEditable
          className="max-w-prose px-3 py-2 text-sm leading-relaxed outline-none"
          spellCheck
          onBlur={flush}
        />
      </EditorProvider>
    </div>
  );
}
