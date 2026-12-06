// PROTOTYPE the five user stops (human-in-the-loop forms), rebuilt from shadcn parts. Every control
// calls an intent of the product-report package (store.intent), exactly what the explorer's buttons and
// the autopilot do, so the process reacts the same way whichever layout hosts the form.
import { AlertTriangle, Check, CheckSquare, RotateCcw, Square, Trash2 } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { type Any, store, useProcess } from "@/process/store";
import { docName, Pill } from "./common";

/** Intents for one form; an `{ error }` result (the decision is not possible yet) is shown in it. */
function useAct() {
  const [error, setError] = useState("");
  const act = (name: string, ...args: Any[]) => {
    const r = store.intent(name, ...args);
    setError(r?.error ?? "");
    return r;
  };
  return [act, error] as const;
}

/**
 * "Select all" while any box is unchecked, else "Unselect all". `set(on)` applies one state to all
 * boxes through the forms' own per-box intents.
 */
function SelectAll({
  checked,
  total,
  set,
}: {
  checked: number;
  total: number;
  set: (on: boolean) => void;
}) {
  const all = total > 0 && checked === total;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-7 text-muted-foreground"
      disabled={!total}
      onClick={() => set(!all)}
    >
      {all ? <Square /> : <CheckSquare />} {all ? "Unselect all" : "Select all"}
    </Button>
  );
}

function Actions({ error, children }: { error: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 space-y-2">
      {error && (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
    </div>
  );
}

function TemplateReview() {
  const [act, error] = useAct();
  const t = useProcess().world.template;
  const [note, setNote] = useState("");
  return (
    <div>
      {t.issues.length > 0 && (
        <Alert className="mb-3 border-state-warn/40">
          <AlertTriangle className="text-state-warn" />
          <AlertDescription>
            The check will refuse:{" "}
            {t.issues.map((i: Any) => `${i.section} misses ${i.missing.join(", ")}`).join("; ")}.
          </AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        {t.sections.map((s: Any) => (
          <div
            key={s.id}
            className="grid grid-cols-[minmax(8rem,12rem)_1fr_auto] items-center gap-2"
          >
            <Input
              value={s.heading}
              onChange={(e) => act("renameSection", s.id, e.target.value)}
              className="h-8 font-medium"
            />
            <Input
              value={s.guidance ?? ""}
              placeholder="Guidance missing: the check will refuse"
              onChange={(e) => act("setGuidance", s.id, e.target.value)}
              className={cn("h-8", !s.guidance && "border-state-warn/60")}
            />
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              title="Drop section"
              onClick={() => act("dropSection", s.id)}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
      <Actions error={error}>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note for a redraft (optional)"
          className="h-8 max-w-64"
        />
        <Button variant="outline" size="sm" onClick={() => act("requestRedraft", note)}>
          <RotateCcw /> Redraft
        </Button>
        <Button size="sm" onClick={() => act("approveTemplate")}>
          <Check /> Approve template
        </Button>
      </Actions>
    </div>
  );
}

function Requirements() {
  const [act, error] = useAct();
  const w = useProcess().world;
  return (
    <div>
      <div className="space-y-3">
        {w.requirements.map((r: Any) => (
          <div key={r.id} className="space-y-1.5">
            <div className="text-sm font-medium">{r.question}</div>
            <div className="flex items-center gap-2">
              <Input
                value={r.answer ?? ""}
                placeholder={r.suggested ?? ""}
                onChange={(e) => act("answer", r.id, e.target.value)}
                className="h-8"
              />
              {r.answer ? (
                <Pill tone={r.assumed ? "warn" : "ok"}>{r.assumed ? "default" : "answered"}</Pill>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  onClick={() => act("acceptSuggestion", r.id)}
                >
                  Use “{r.suggested}”
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      <Actions error={error}>
        <Button variant="outline" size="sm" onClick={() => act("acceptAllSuggestions")}>
          Accept all suggestions
        </Button>
        <Button size="sm" onClick={() => act("settleRequirements")}>
          <Check /> Continue
        </Button>
      </Actions>
    </div>
  );
}

function TocConfirm() {
  const [act, error] = useAct();
  const w = useProcess().world;
  return (
    <div>
      <div className="divide-y">
        {w.toc.map((p: Any) => (
          <div key={p.id} className="py-2.5 first:pt-0">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium">{p.heading}</span>
              <div className="flex items-center">
                {p.phase !== "analysis" && (
                  <SelectAll
                    checked={p.sources.length}
                    total={w.docset.length}
                    set={(on) => {
                      for (const d of w.docset)
                        if (p.sources.includes(d.id) !== on) act("toggleSource", p.id, d.id);
                    }}
                  />
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-muted-foreground"
                  onClick={() => act("dropPart", p.id)}
                >
                  <Trash2 /> Drop
                </Button>
              </div>
            </div>
            {p.phase === "analysis" ? (
              <p className="text-xs text-muted-foreground italic">
                Analysis part: reads the other parts.
              </p>
            ) : (
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {w.docset.map((d: Any) => (
                  <label key={d.id} className="flex items-center gap-1.5 text-xs">
                    <Checkbox
                      checked={p.sources.includes(d.id)}
                      onCheckedChange={() => act("toggleSource", p.id, d.id)}
                    />
                    <span className="font-mono">{d.id}</span>{" "}
                    <span className="text-muted-foreground">{docName(w, d.id)}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <Actions error={error}>
        <Button size="sm" onClick={() => act("confirmToc")}>
          <Check /> Confirm table of contents
        </Button>
      </Actions>
    </div>
  );
}

function GapsReview() {
  const [act, error] = useAct();
  const w = useProcess().world;
  const withGaps = w.toc.filter((p: Any) => p.gaps.length);
  return (
    <div>
      <div className="space-y-3">
        {withGaps.map((p: Any) => (
          <div key={p.id} className="rounded-lg border p-3">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-medium">{p.heading}</span>
              {p.gaps.map((g: string) => (
                <Pill key={g} tone="warn">
                  {g}
                </Pill>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              Looked in {p.lookedIn.join(", ") || "nothing"}. Look in:
              <Select
                value={p.hints[0] ?? "none"}
                onValueChange={(v) => act("hint", p.id, v === "none" ? "" : v)}
              >
                <SelectTrigger size="sm" className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—</SelectItem>
                  {w.docset.map((d: Any) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.id} · {docName(w, d.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        ))}
      </div>
      <Actions error={error}>
        <Button variant="outline" size="sm" onClick={() => act("acceptGaps")}>
          Accept the gaps
        </Button>
        <Button size="sm" onClick={() => act("retryGaps")}>
          <RotateCcw /> Retry with hints
        </Button>
      </Actions>
    </div>
  );
}

function ReportReview() {
  const [act, error] = useAct();
  const w = useProcess().world;
  const note = (id: string) =>
    w.findings.find((x: Any) => x.part === id)?.text ?? "Revise as discussed.";
  return (
    <div>
      <div className="-mt-1 mb-1 flex justify-end">
        <SelectAll
          checked={w.toc.filter((p: Any) => p.revise).length}
          total={w.toc.length}
          set={(on) => {
            for (const p of w.toc)
              if (Boolean(p.revise) !== on) act("markRevise", p.id, on ? note(p.id) : "");
          }}
        />
      </div>
      <div className="divide-y">
        {w.toc.map((p: Any) => {
          const f = w.findings.filter((x: Any) => x.part === p.id);
          return (
            <div key={p.id} className="py-2 first:pt-0">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={Boolean(p.revise)}
                  onCheckedChange={(on) => act("markRevise", p.id, on ? note(p.id) : "")}
                />
                <span className="font-medium">{p.heading}</span>
                <span className="text-muted-foreground">— send back</span>
              </label>
              {f.map((x: Any) => (
                <div
                  key={x.id}
                  className="mt-1 ml-6 flex items-start gap-1.5 text-xs text-muted-foreground"
                >
                  <Pill tone={x.kind === "unsupported" ? "warn" : "muted"}>{x.kind}</Pill> {x.text}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <Actions error={error}>
        <Button variant="outline" size="sm" onClick={() => act("requestRevision")}>
          <RotateCcw /> Request revision
        </Button>
        <Button size="sm" onClick={() => act("approveReport")}>
          <Check /> Approve report
        </Button>
      </Actions>
    </div>
  );
}

export const STOPS: Record<string, { title: string; ask: string; Form: React.FC }> = {
  ReviewTemplate: {
    title: "Review the template",
    ask: "I drafted the report template. Rename, re-guide or drop sections, then approve it.",
    Form: TemplateReview,
  },
  Requirements: {
    title: "Requirements",
    ask: "A few questions before I map the sources. Suggestions come from the docset.",
    Form: Requirements,
  },
  ConfirmToc: {
    title: "Confirm the table of contents",
    ask: "Here is the plan: one part per section, with the documents each will read.",
    Form: TocConfirm,
  },
  ReviewGaps: {
    title: "Review gaps",
    ask: "Some fields are still unfilled. Point me at a document, or accept the gaps.",
    Form: GapsReview,
  },
  ReviewReport: {
    title: "Review the report",
    ask: "The report is assembled and audited. Send sections back, or approve it.",
    Form: ReportReview,
  },
};

/** The form for the stop the process is waiting on (or nothing). */
export function StopForm({ state }: { state: string }) {
  const s = STOPS[state];
  return s ? <s.Form /> : null;
}
