// PROTOTYPE the Document catalog component: a Portable Text document drawn with theme typography.
// Supports what the catalog promises: h1/h2/normal blocks, strong/em decorators and `citation`
// annotations { doc, page, quote }, numbered in reading order; a citation click calls `onCite`.
// biome-ignore-all lint/suspicious/noExplicitAny: Portable Text blocks are open JSON

import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type Cite = [string, number, string];

export function PortableDocument({
  blocks,
  onCite,
}: {
  blocks: any[];
  onCite?: (c: Cite) => void;
}) {
  let n = 0;
  const renderSpan = (span: any, block: any): ReactNode => {
    let node: ReactNode = span.text;
    for (const mark of span.marks ?? []) {
      if (mark === "strong") node = <strong key="b">{node}</strong>;
      else if (mark === "em") node = <em key="i">{node}</em>;
      else {
        const def = block.markDefs?.find((d: any) => d._key === mark);
        if (def?._type !== "citation") continue;
        const no = ++n;
        node = (
          <Tooltip key={mark}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => onCite?.([def.doc, def.page, def.quote])}
                className="cursor-pointer rounded-sm border-b border-dotted border-primary bg-primary/10 text-left hover:bg-primary/20"
              >
                {node}
                <sup className="ml-px font-semibold text-primary">{no}</sup>
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {def.doc} p.{def.page + 1}: “{def.quote}”
            </TooltipContent>
          </Tooltip>
        );
      }
    }
    return <span key={span._key}>{node}</span>;
  };
  return (
    <div className="max-w-prose text-sm leading-relaxed">
      {blocks.map((b) => {
        const kids = (b.children ?? []).map((s: any) => renderSpan(s, b));
        if (b.style === "h1")
          return (
            <h1 key={b._key} className="mt-1 mb-3 text-xl font-bold tracking-tight">
              {kids}
            </h1>
          );
        if (b.style === "h2")
          return (
            <h2 key={b._key} className="mt-4 mb-1 text-base font-semibold">
              {kids}
            </h2>
          );
        return (
          <p key={b._key} className="mb-2">
            {kids}
          </p>
        );
      })}
    </div>
  );
}
