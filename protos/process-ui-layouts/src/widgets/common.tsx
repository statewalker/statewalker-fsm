// PROTOTYPE small shared pieces: status badges, document chips, citations. A citation click goes
// through CiteContext so each layout decides where the source opens (a sheet, a tab, a panel).
import { createContext, Fragment, type ReactNode, useContext } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { type Any, store } from "@/process/store";

export type CiteTarget = { doc: string; page: number; quote: string };

/** Default: focus the document viewer on the cited page. Layouts wrap this to also reveal it. */
export const CiteContext = createContext<(c: CiteTarget) => void>((c) =>
  store.intent("focus", c.doc, c.page, c.quote),
);
export const useCite = () => useContext(CiteContext);

const TONE: Record<string, string> = {
  ok: "border-transparent bg-state-done/15 text-state-done",
  warn: "border-transparent bg-state-warn/15 text-state-warn",
  busy: "border-transparent bg-primary/10 text-primary",
  user: "border-transparent bg-state-user/15 text-state-user",
  muted: "",
};
const STATUS_TONE: Record<string, keyof typeof TONE> = {
  planned: "muted",
  listed: "muted",
  searching: "busy",
  reading: "busy",
  extracting: "busy",
  checking: "busy",
  writing: "busy",
  analysing: "busy",
  read: "busy",
  filled: "ok",
  analysed: "ok",
  indexed: "ok",
  done: "ok",
  gap: "warn",
  running: "busy",
  stopped: "warn",
};

export function Pill({
  tone = "muted",
  className,
  children,
}: {
  tone?: keyof typeof TONE;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Badge variant="outline" className={cn("font-normal", TONE[tone], className)}>
      {children}
    </Badge>
  );
}

export const StatusPill = ({ status }: { status: string }) => (
  <Pill tone={STATUS_TONE[status] ?? "muted"}>{status}</Pill>
);

export const docName = (w: Any, id: string) => {
  const d = w.docset.find((x: Any) => x.id === id);
  return d ? (d.title.split(" — ")[1] ?? d.title).replace(/\.(pdf|docx|xlsx)$/, "") : id;
};

export function DocChip({ id }: { id: string }) {
  const cite = useCite();
  return (
    <button
      type="button"
      onClick={() => cite({ doc: id, page: 0, quote: "" })}
      className="inline-flex items-center gap-1 rounded-md border bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground hover:text-foreground"
    >
      {id} · {docName(store.world, id)}
    </button>
  );
}

/** Part text with its [n] markers turned into citation buttons. */
export function CitedText({
  text,
  facts,
  className,
}: {
  text: string;
  facts: Any[];
  className?: string;
}) {
  const cite = useCite();
  const parts = (text ?? "").split(/(\[\d+\])/);
  return (
    <p className={cn("leading-relaxed", className)}>
      {parts.map((p, i) => {
        const m = p.match(/^\[(\d+)\]$/);
        const c = m && facts[Number(m[1]) - 1]?.cite;
        if (!c) return <Fragment key={i}>{p}</Fragment>;
        return (
          <button
            key={i}
            type="button"
            title={`${c[0]} p.${c[1] + 1}: “${c[2]}”`}
            onClick={() => cite({ doc: c[0], page: c[1], quote: c[2] })}
            className="mx-px align-super text-[10px] font-semibold text-primary hover:underline"
          >
            {m[1]}
          </button>
        );
      })}
    </p>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-4 mb-2 flex items-center justify-between first:mt-0">
      <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {children}
      </h4>
      {right}
    </div>
  );
}
