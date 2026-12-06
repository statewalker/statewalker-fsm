// PROTOTYPE the catalog's React renderers: every component name of src/a2ui/ui.ts drawn with
// shadcn parts and theme tokens only. A renderer gets the component's JSON (`def`) and renders its
// children by id; it sends actions through `useAct`, never calls the backend.
// biome-ignore-all lint/suspicious/noExplicitAny: props arrive as JSON and are read by the catalog contract

import {
  ChevronDown,
  ChevronRight,
  CircleDot,
  CircleOff,
  Download as DownloadIcon,
  GitFork,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  StepForward,
  UserRound,
} from "lucide-react";
import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Button as UiButton } from "@/components/ui/button";
import {
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Card as UiCard,
} from "@/components/ui/card";
import { Checkbox as UiCheckbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Select as UiSelect,
} from "@/components/ui/select";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Table as UiTable,
} from "@/components/ui/table";
import { TabsContent, TabsList, TabsTrigger, Tabs as UiTabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroupItem, ToggleGroup as UiToggleGroup } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { isBinding } from "../protocol";
import type { BadgeSpec, BreakpointSpec, Tone } from "../ui";
import { PortableDocument } from "./document";
import { DocumentEditor } from "./document-editor";
import { StateChart } from "./state-chart";
import { type RenderProps, useAct, useBinding } from "./surface-view";
import { Tree } from "./tree";

export const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  play: Play,
  pause: Pause,
  step: StepForward,
  restart: RotateCcw,
  breakpoints: CircleDot,
  "breakpoints-off": CircleOff,
  info: Info,
  download: DownloadIcon,
  /** A state that spawns sub-processes (one worker per item). */
  spawn: GitFork,
  /** A state that waits for the user: a form, a review, a confirmation. */
  user: UserRound,
  /** A state the selected model level adds to the level before. */
  new: Sparkles,
  /** A parent state that only groups its sub-states (no handler of its own). */
  group: Layers,
};

export const NEW_TIP = "New at this model level: not in the level before";

const GAP: Record<string, string> = {
  none: "gap-0",
  xs: "gap-1",
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
};

/** Theme-token classes per tone: the theme's primary is the accent, chart colours mark states. */
export const TONE: Record<Tone, string> = {
  neutral: "bg-secondary text-secondary-foreground",
  good: "bg-state-done/15 text-state-done",
  warn: "bg-warn/15 text-warn",
  bad: "bg-destructive/15 text-destructive",
  accent: "bg-primary text-primary-foreground",
  user: "bg-state-user/15 text-state-user",
  busy: "border-primary/50 text-primary animate-pulse",
  outline: "border-border text-muted-foreground",
};

/** Wrap `node` in a shadcn tooltip when there is a text. */
export function Tip({ text, children }: { text?: string; children: ReactNode }) {
  if (!text) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent className="max-w-xs">{text}</TooltipContent>
    </Tooltip>
  );
}

export function ToneBadge({
  text,
  tone = "neutral",
  tooltip,
  icon,
  onClick,
}: BadgeSpec & { onClick?: () => void }) {
  const Icon = icon ? ICONS[icon] : undefined;
  return (
    <Tip text={tooltip}>
      <UiBadge
        variant="outline"
        className={cn(
          "font-mono text-[11px]",
          TONE[tone],
          !text && "px-1",
          onClick && "cursor-pointer",
        )}
        onClick={onClick}
      >
        {Icon && <Icon className="size-3" />}
        {text}
      </UiBadge>
    </Tip>
  );
}

/** The breakpoint dot before a state's name: red when set, ringed when the run stopped on it. */
export function BreakpointDot({
  on,
  hit,
  onToggle,
}: {
  on: boolean;
  hit?: boolean;
  onToggle: () => void;
}) {
  return (
    <Tip
      text={
        on ? "Remove the breakpoint" : "Breakpoint: pause the process when it enters this state"
      }
    >
      <button
        type="button"
        aria-label="breakpoint"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={cn(
          "size-2.5 shrink-0 rounded-full border transition-colors",
          on
            ? "border-destructive bg-destructive"
            : "border-muted-foreground/40 bg-transparent hover:border-destructive hover:bg-destructive/40",
          hit && "ring-2 ring-destructive/40 ring-offset-1 ring-offset-background",
        )}
      />
    </Tip>
  );
}

function Column({ def, child }: RenderProps) {
  return (
    <div className={cn("flex min-w-0 flex-col", GAP[def.gap as string] ?? "gap-3")}>
      {(def.children as string[] | undefined)?.map(child)}
    </div>
  );
}

/** Main and side columns. A container query, not a media query: the workspace pane is resizable. */
function Split({ def, child }: RenderProps) {
  const [main, side] = (def.children as string[] | undefined) ?? [];
  return (
    <div className="@container min-w-0">
      <div className="flex min-w-0 flex-col items-start gap-4 @3xl:flex-row">
        <div className="w-full min-w-0 flex-1">{main && child(main)}</div>
        <div className="w-full min-w-0 @3xl:w-[40%] @3xl:shrink-0">{side && child(side)}</div>
      </div>
    </div>
  );
}

function Row({ def, child }: RenderProps) {
  const align =
    {
      start: "justify-start",
      center: "items-center",
      end: "justify-end",
      between: "justify-between",
    }[def.align as string] ?? "";
  return (
    <div
      className={cn(
        "flex min-w-0 items-start",
        GAP[def.gap as string] ?? "gap-2",
        Boolean(def.wrap) && "flex-wrap",
        align,
        def.align === "between" && "items-center",
        def.align === "end" && "items-center",
      )}
    >
      {(def.children as string[] | undefined)?.map(child)}
    </div>
  );
}

function Card({ def, child }: RenderProps) {
  const badges = (def.badges as BadgeSpec[] | undefined) ?? [];
  return (
    <UiCard
      className={cn(
        "gap-3 py-4",
        def.tone === "stop" && "border-state-user ring-2 ring-state-user/20",
        def.tone === "final" && "border-primary ring-2 ring-primary/15",
      )}
    >
      <CardHeader className="px-4">
        <CardTitle className="text-sm">{def.title as string}</CardTitle>
        {def.subtitle ? (
          <CardDescription className="text-xs">{def.subtitle as string}</CardDescription>
        ) : null}
        {badges.length > 0 && (
          <CardAction className="flex gap-1">
            {badges.map((b) => (
              <ToneBadge key={`${b.icon ?? ""}${b.text}`} {...b} />
            ))}
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3 px-4">
        {(def.children as string[] | undefined)?.map(child)}
      </CardContent>
    </UiCard>
  );
}

function Section({ def, child }: RenderProps) {
  const act = useAct(def.id);
  const controlled = Boolean(def.toggle);
  const [local, setLocal] = useState<boolean>((def.open as boolean | undefined) ?? true);
  const open = controlled ? Boolean(def.open) : local;
  const setOpen = (next: boolean) =>
    controlled ? act(def.toggle as any, { open }) : setLocal(next);
  const badges = (def.badges as BadgeSpec[] | undefined) ?? [];
  const bp = def.breakpoint as BreakpointSpec | undefined;
  const tone = def.tone as string;
  const kids = (def.children as string[] | undefined) ?? [];
  // The inspected state's panel (picked in the tree or on a chart) scrolls into view.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tone === "inspected") ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [tone]);
  return (
    <Collapsible
      ref={ref}
      open={open}
      onOpenChange={setOpen}
      data-panel={def.id}
      className={cn(
        "min-w-0",
        !def.flat && "rounded-lg border bg-card",
        tone === "visited" && "border-primary/30",
        tone === "active" && "border-primary ring-2 ring-primary/15",
        tone === "user" && "border-l-4 border-l-state-user",
        tone === "inspected" && "outline-2 outline-offset-2 outline-dashed outline-foreground",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 items-center gap-1.5 text-sm",
          def.flat ? "py-1" : "px-2 py-1.5",
        )}
      >
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex min-w-0 items-center gap-1 text-left text-muted-foreground hover:text-foreground"
          >
            {open ? (
              <ChevronDown className="size-3.5 shrink-0" />
            ) : (
              <ChevronRight className="size-3.5 shrink-0" />
            )}
          </button>
        </CollapsibleTrigger>
        {bp && <BreakpointDot on={bp.on} hit={bp.hit} onToggle={() => act(bp.action)} />}
        <Tip text={def.tooltip as string | undefined}>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className={cn(
              "truncate text-left font-medium",
              Boolean(def.flat) && "text-xs uppercase tracking-wide text-muted-foreground",
              tone === "active" && "font-semibold text-primary",
              tone === "visited" && "text-foreground",
            )}
          >
            {def.title as string}
          </button>
        </Tip>
        <div className="flex min-w-0 flex-wrap gap-1">
          {badges.map((b, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a static list whose labels may repeat
            <ToneBadge key={`${b.text}${i}`} {...b} />
          ))}
        </div>
        {def.inspect ? (
          <UiButton
            variant="ghost"
            size="icon-xs"
            className="ml-auto text-muted-foreground"
            aria-label="inspect"
            onClick={() => act(def.inspect as any)}
          >
            <Info />
          </UiButton>
        ) : null}
      </div>
      <CollapsibleContent
        className={cn("flex flex-col gap-2", def.flat ? "pb-2 pl-1" : "px-3 pb-3 pl-5")}
      >
        {kids.map(child)}
      </CollapsibleContent>
    </Collapsible>
  );
}

const TEXT: Record<string, string> = {
  body: "text-sm",
  small: "text-xs",
  muted: "text-xs text-muted-foreground",
  strong: "text-sm font-medium",
  label: "text-[11px] font-medium uppercase tracking-wide text-muted-foreground",
  heading: "text-base font-semibold",
  title: "text-sm font-semibold",
  mono: "font-mono text-xs",
};

function Text({ def }: RenderProps) {
  const act = useAct(def.id);
  const text = String(def.text ?? "");
  const hl = def.highlight as string | undefined;
  const at = hl ? text.indexOf(hl) : -1;
  const body =
    at >= 0 && hl ? (
      <>
        {text.slice(0, at)}
        <mark className="rounded-sm bg-primary/20 px-0.5 text-foreground">{hl}</mark>
        {text.slice(at + hl.length)}
      </>
    ) : (
      text
    );
  const cls = cn(TEXT[def.variant as string] ?? TEXT.body, "min-w-0 break-words");
  const node = def.action ? (
    <button
      type="button"
      className={cn(cls, "text-left text-primary underline-offset-2 hover:underline")}
      onClick={() => act(def.action as any)}
    >
      {body}
    </button>
  ) : (
    <span className={cls}>{body}</span>
  );
  return <Tip text={def.tooltip as string | undefined}>{node}</Tip>;
}

function Code({ def }: RenderProps) {
  return (
    // The viewport inherits the cap: on the root alone, the content would spill out of the border.
    <ScrollArea
      className="rounded-md border bg-muted/40 [&>[data-slot=scroll-area-viewport]]:max-h-[inherit]"
      style={{ maxHeight: (def.maxHeight as number) ?? 260 }}
    >
      <pre className="p-2 font-mono text-[11.5px] whitespace-pre-wrap">{def.text as string}</pre>
    </ScrollArea>
  );
}

function Badge({ def }: RenderProps) {
  const act = useAct(def.id);
  return (
    <ToneBadge
      text={def.text as string}
      tone={def.tone as Tone}
      tooltip={def.tooltip as string}
      icon={def.icon as string | undefined}
      onClick={def.action ? () => act(def.action as any) : undefined}
    />
  );
}

function Button({ def }: RenderProps) {
  const act = useAct(def.id);
  const Icon = def.icon ? ICONS[def.icon as string] : undefined;
  const iconOnly = def.size === "icon";
  return (
    <Tip text={(def.tooltip as string) ?? (iconOnly ? (def.label as string) : undefined)}>
      <UiButton
        variant={(def.variant as any) ?? "default"}
        size={iconOnly ? "icon-sm" : ((def.size as any) ?? "sm")}
        disabled={Boolean(def.disabled)}
        aria-label={def.label as string}
        onClick={() => act(def.action as any)}
      >
        {Icon && <Icon />}
        {!iconOnly && (def.label as string)}
      </UiButton>
    </Tip>
  );
}

/**
 * A literal `value` is the server's: typing is local and the action goes out on commit (blur or
 * Enter) with `value`. A bound value lives in the data model; `submit` goes out on Enter.
 */
function TextField({ def }: RenderProps) {
  const act = useAct(def.id);
  const bound = isBinding(def.value) ? def.value.path : undefined;
  const [boundValue, setBound] = useBinding(bound ?? "/__none");
  const [local, setLocal] = useState(String((bound ? "" : def.value) ?? ""));
  useEffect(() => {
    if (!bound) setLocal(String(def.value ?? ""));
  }, [def.value, bound]);
  const value = bound ? String(boundValue ?? "") : local;
  const set = (v: string) => (bound ? setBound(v) : setLocal(v));
  const commit = () => {
    if (!bound && def.action && local !== String(def.value ?? ""))
      act(def.action as any, { value: local });
  };
  const common = {
    value,
    placeholder: def.placeholder as string | undefined,
    onBlur: commit,
    className: cn(Boolean(def.mono) && "font-mono text-xs", "min-w-0"),
  };
  if (def.multiline)
    return (
      <Textarea
        {...common}
        rows={(def.rows as number) ?? 4}
        onChange={(e) => set(e.target.value)}
      />
    );
  return (
    <Input
      {...common}
      className={cn(common.className, "h-8")}
      onChange={(e) => set(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        if (def.submit) act(def.submit as any);
        else commit();
      }}
    />
  );
}

function Checkbox({ def }: RenderProps) {
  const act = useAct(def.id);
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the shadcn checkbox renders the control inside
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <UiCheckbox checked={Boolean(def.checked)} onCheckedChange={() => act(def.action as any)} />
      {def.label as string}
    </label>
  );
}

function Select({ def }: RenderProps) {
  const act = useAct(def.id);
  const options = def.options as Array<{ value: string; label: string }>;
  return (
    <UiSelect
      value={(def.value as string) || undefined}
      onValueChange={(v) => act(def.action as any, { value: v })}
    >
      <SelectTrigger size="sm" className="min-w-28">
        <SelectValue placeholder={(def.placeholder as string) ?? "—"} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </UiSelect>
  );
}

function ToggleGroup({ def }: RenderProps) {
  const act = useAct(def.id);
  const options = def.options as Array<{ value: string; label: string; tooltip?: string }>;
  const items = options.map((o) => (
    <Tip key={o.value} text={o.tooltip}>
      <ToggleGroupItem
        value={o.value}
        className="px-2.5 text-xs aria-checked:bg-primary aria-checked:text-primary-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
      >
        {o.label}
      </ToggleGroupItem>
    </Tip>
  ));
  return def.type === "multiple" ? (
    <UiToggleGroup
      type="multiple"
      variant="outline"
      size="sm"
      value={def.value as string[]}
      onValueChange={(v) => act(def.action as any, { value: v })}
    >
      {items}
    </UiToggleGroup>
  ) : (
    <UiToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={def.value as string}
      onValueChange={(v) => v && act(def.action as any, { value: v })}
    >
      {items}
    </UiToggleGroup>
  );
}

function Tabs({ def, child }: RenderProps) {
  const act = useAct(def.id);
  const tabs = def.tabs as Array<{ value: string; label: string; child: string }>;
  const controlled = def.action
    ? {
        value: def.value as string,
        onValueChange: (v: string) => act(def.action as any, { value: v }),
      }
    : { defaultValue: tabs[0]?.value };
  return (
    <UiTabs {...controlled} className="min-w-0">
      <TabsList>
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} className="text-xs">
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((t) => (
        <TabsContent key={t.value} value={t.value} className="min-w-0 pt-2">
          {child(t.child)}
        </TabsContent>
      ))}
    </UiTabs>
  );
}

function Table({ def, child }: RenderProps) {
  const rows = def.rows as Array<{ tone?: string; cells: string[] }>;
  return (
    <UiTable className="text-xs">
      <TableHeader>
        <TableRow>
          {(def.columns as string[]).map((c, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a static list whose labels may repeat
            <TableHead key={`${c}${i}`} className="h-8 text-xs">
              {c}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity beyond their position
          <TableRow
            key={i}
            className={cn(r.tone === "warn" && "bg-warn/10", r.tone === "focus" && "bg-accent")}
          >
            {r.cells.map((c) => (
              <TableCell key={c} className="py-1.5 align-top whitespace-normal">
                {child(c)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </UiTable>
  );
}

function AlertC({ def }: RenderProps) {
  const tone = def.tone as string;
  return (
    <Alert
      variant={tone === "bad" ? "destructive" : "default"}
      className={cn(
        "py-2",
        tone === "warn" && "border-warn/50 text-warn",
        tone === "info" && "border-primary/40",
      )}
    >
      {def.title ? <AlertTitle>{def.title as string}</AlertTitle> : null}
      <AlertDescription className="text-xs">{def.text as string}</AlertDescription>
    </Alert>
  );
}

function KeyValue({ def }: RenderProps) {
  const items = def.items as Array<{ key: string; value: string }>;
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-3 gap-y-0.5 text-xs">
      {items.map((it) => (
        <div key={it.key} className="contents">
          <dt className="text-muted-foreground">{it.key}</dt>
          <dd className="min-w-0 break-words">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function DocumentC({ def }: RenderProps) {
  const act = useAct(def.id);
  const onCite = def.action
    ? (c: [string, number, string]) => act(def.action as any, { value: c })
    : undefined;
  if (!def.edit) return <PortableDocument blocks={def.blocks as any[]} onCite={onCite} />;
  // The value is wrapped: an intent gets an array value spread into its arguments.
  return (
    <DocumentEditor
      key={String(def.revision ?? "")}
      blocks={def.blocks as any[]}
      onCite={(c) => onCite?.(c)}
      onEdit={(blocks) => act(def.edit as any, { value: [blocks] })}
    />
  );
}

function Download({ def }: RenderProps) {
  const href = `data:${def.mime};charset=utf-8,${encodeURIComponent(def.content as string)}`;
  return (
    <UiButton asChild variant="outline" size="sm">
      <a href={href} download={def.filename as string}>
        <DownloadIcon />
        {def.label as string}
      </a>
    </UiButton>
  );
}

function TreeC({ def }: RenderProps) {
  const act = useAct(def.id);
  return <Tree nodes={def.nodes as any[]} act={act} empty={def.empty as string | undefined} />;
}

function StateChartC({ def }: RenderProps) {
  const act = useAct(def.id);
  return <StateChart spec={def as any} act={act} />;
}

export const catalog: Record<string, ComponentType<RenderProps>> = {
  Column,
  Row,
  Split,
  Card,
  Section,
  Text,
  Code,
  Badge,
  Button,
  TextField,
  Checkbox,
  Select,
  ToggleGroup,
  Tabs,
  Table,
  Alert: AlertC,
  KeyValue,
  Document: DocumentC,
  Download,
  Tree: TreeC,
  StateChart: StateChartC,
};
