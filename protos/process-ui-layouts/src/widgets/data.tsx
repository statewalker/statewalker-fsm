// PROTOTYPE read-only data views (the explorer's widgets, rebuilt from shadcn parts): examples,
// template, docset, table of contents, one part's extraction, and the document viewer.
import { FileText, Quote } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { type Any, store, useProcess } from "@/process/store";
import { CitedText, DocChip, Pill, SectionTitle, StatusPill, useCite } from "./common";

export function ExamplesView() {
  const w = useProcess().world;
  if (!w) return null;
  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Example</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Sections found</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {w.examples.map((e: Any) => (
            <TableRow key={e.id}>
              <TableCell className="font-medium">{e.title}</TableCell>
              <TableCell>
                <StatusPill status={e.status} />
              </TableCell>
              <TableCell className="whitespace-normal">
                <div className="flex flex-wrap gap-1">
                  {e.sections.map((s: Any, i: number) => (
                    <Pill key={i}>{s.heading}</Pill>
                  ))}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {w.structure?.length > 0 && (
        <>
          <SectionTitle>Common structure</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {w.structure.map((s: Any) => (
              <Pill key={s.id} tone={s.freq * 2 >= s.of ? "ok" : "muted"}>
                {s.id} · {s.freq}/{s.of}
              </Pill>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function TemplateView() {
  const t = useProcess().world?.template;
  if (!t?.sections.length)
    return <p className="text-sm text-muted-foreground">No template drafted yet.</p>;
  const issue = (id: string) => t.issues.find((i: Any) => i.section === id);
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        Version {t.version}
        {t.approved && <Pill tone="ok">approved</Pill>}
        {t.issues.length > 0 && <Pill tone="warn">{t.issues.length} issue(s)</Pill>}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Section</TableHead>
            <TableHead>Kind</TableHead>
            <TableHead>Guidance</TableHead>
            <TableHead className="text-right">Words</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {t.sections.map((s: Any) => (
            <TableRow key={s.id} className={cn(issue(s.id) && "bg-state-warn/10")}>
              <TableCell className="font-medium">{s.heading}</TableCell>
              <TableCell>
                <Pill>{s.kind}</Pill>
              </TableCell>
              <TableCell className="whitespace-normal text-muted-foreground">
                {s.guidance || <span className="text-state-warn">missing</span>}
              </TableCell>
              <TableCell className="text-right tabular-nums">{s.length}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function DocsetView() {
  const w = useProcess().world;
  if (!w) return null;
  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Document</TableHead>
            <TableHead>Product</TableHead>
            <TableHead className="text-right">Pages</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {w.docset.map((d: Any) => (
            <TableRow key={d.id}>
              <TableCell>
                <DocChip id={d.id} />
              </TableCell>
              <TableCell className="text-muted-foreground">{d.product}</TableCell>
              <TableCell className="text-right tabular-nums">{d.pages.length}</TableCell>
              <TableCell>
                <StatusPill status={d.indexed ? "indexed" : "listed"} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {w.product && (
        <>
          <SectionTitle>Product vote</SectionTitle>
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            {Object.entries(w.product.votes).map(([k, v]) => (
              <Pill key={k} tone={k === w.product.name ? "ok" : "muted"}>
                {k}: {String(v)}
              </Pill>
            ))}
            <span className="text-muted-foreground">→</span> <b>{w.product.name}</b>{" "}
            <span className="text-muted-foreground">({Math.round(w.product.share * 100)}%)</span>
          </div>
        </>
      )}
    </div>
  );
}

/** The parts being written: status, sources, the text so far with its citations. */
export function TocView({ compact = false }: { compact?: boolean }) {
  const w = useProcess().world;
  if (!w?.toc.length) return <p className="text-sm text-muted-foreground">No parts planned yet.</p>;
  return (
    <div className="divide-y">
      {w.toc.map((p: Any) => (
        <div key={p.id} className="py-2.5 first:pt-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium">{p.heading}</span>
            <StatusPill status={p.status} />
            {p.attempts > 1 && <Pill tone="warn">{p.attempts} attempts</Pill>}
            {p.gaps.map((g: string) => (
              <Pill key={g} tone="warn">
                gap: {g}
              </Pill>
            ))}
            {!compact && (
              <span className="ml-auto flex flex-wrap gap-1">
                {p.phase === "analysis" ? (
                  <span className="text-xs text-muted-foreground italic">
                    reads the other parts
                  </span>
                ) : (
                  p.sources.map((d: string) => <DocChip key={d} id={d} />)
                )}
              </span>
            )}
          </div>
          {!compact && p.text && (
            <CitedText
              text={p.text}
              facts={p.facts}
              className="mt-1 text-sm text-muted-foreground"
            />
          )}
        </div>
      ))}
    </div>
  );
}

/** One PartExtraction worker: passages, facts with their verification, the written text. */
export function PartView({ run }: { run: Any }) {
  useProcess();
  const cite = useCite();
  const p = run.item;
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <b>{p.heading}</b> <StatusPill status={p.status} />{" "}
        <span className="text-muted-foreground">
          attempt {p.attempts} · looked in {p.lookedIn.join(", ") || "—"}
        </span>
      </div>
      {p.facts.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Field</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Quote</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {p.facts.map((f: Any, i: number) => (
              <TableRow key={i} className={cn(f.verified === false && "bg-destructive/10")}>
                <TableCell>{f.field}</TableCell>
                <TableCell className="whitespace-normal">{f.value}</TableCell>
                <TableCell className="whitespace-normal">
                  {f.cite ? (
                    <button
                      type="button"
                      className="text-left text-primary hover:underline"
                      onClick={() => cite({ doc: f.cite[0], page: f.cite[1], quote: f.cite[2] })}
                    >
                      “{f.cite[2]}”
                    </button>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  {f.verified === undefined ? null : f.verified ? (
                    <Pill tone="ok">on page</Pill>
                  ) : (
                    <Pill tone="warn">not on page</Pill>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {p.text && <CitedText text={p.text} facts={p.facts} />}
    </div>
  );
}

/** The docset document in focus, its pages, the cited quote highlighted. */
export function DocumentViewer() {
  const w = useProcess().world;
  if (!w?.docset.length)
    return <p className="text-sm text-muted-foreground">No document read yet.</p>;
  const f = w.focus ?? {};
  const doc = w.docset.find((d: Any) => d.id === f.doc) ?? w.docset[0];
  const mark = (text: string, i: number) => {
    if (!(doc.id === f.doc && i === f.page && f.quote)) return text;
    const at = text.indexOf(f.quote);
    if (at < 0)
      return (
        <>
          {text}
          <Alert className="mt-2 border-state-warn/40 text-state-warn">
            <Quote />
            <AlertDescription className="text-state-warn">
              Quote not on this page: “{f.quote}”
            </AlertDescription>
          </Alert>
        </>
      );
    return (
      <>
        {text.slice(0, at)}
        <mark className="rounded bg-state-warn/30 px-0.5 text-foreground">{f.quote}</mark>
        {text.slice(at + f.quote.length)}
      </>
    );
  };
  return (
    <div className="space-y-3">
      <Tabs value={doc.id} onValueChange={(id) => store.intent("focus", id, 0, "")}>
        <TabsList className="flex-wrap">
          {w.docset.map((d: Any) => (
            <TabsTrigger key={d.id} value={d.id} className="font-mono text-xs">
              {d.id}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <FileText className="size-4" /> {doc.title}
      </div>
      {doc.pages.map((t: string, i: number) => (
        <div
          key={i}
          className={cn(
            "rounded-md border p-3 text-sm leading-relaxed",
            doc.id === f.doc && i === f.page && "border-primary/50 bg-primary/5",
          )}
        >
          <span className="mr-2 font-mono text-xs text-muted-foreground">p.{i + 1}</span>
          {mark(t, i)}
        </div>
      ))}
    </div>
  );
}
