// The standard panels: data at the cursor and watches (the Debug session), breakpoints and held
// events (Run control, read-only unless the run is live), and the query console.
import {
  type Breakpoint,
  type BreakpointKind,
  type BreakpointState,
  type ConsoleResult,
  DEBUGGER_ACTIONS,
  ROOT_INSTANCE,
  type WatchView,
} from "@statewalker/fsm.process";
import { Button, cn } from "@statewalker/ui.view.shadcn";
import type { ComponentProps } from "@statewalker/webrun-views-react";
import { EraserIcon, PlayIcon, PlusIcon, XIcon, ZapIcon } from "lucide-react";
import { useId, useState } from "react";
import { Badge } from "../ui/badge.tsx";
import { Checkbox } from "../ui/checkbox.tsx";
import { Field, FieldLabel } from "../ui/field.tsx";
import { Input } from "../ui/input.tsx";
import { NativeSelect, NativeSelectOption } from "../ui/native-select.tsx";
import { StatusBadge } from "../ui/status-badge.tsx";
import { Table, TableBody, TableCell, TableHead, TableRow } from "../ui/table.tsx";
import { act, isLive, listOf, PanelEmpty, PanelShell, text, usePanelModel } from "./common.tsx";

const A = DEBUGGER_ACTIONS;

/** The picked instance (the root without a pick) at the cursor: status, path, variables. */
export function DataPanel(p: ComponentProps) {
  const { context, instance } = usePanelModel(p, "data");
  if (!instance) {
    return (
      <PanelShell panel="data" context={context}>
        <PanelEmpty>No instance.</PanelEmpty>
      </PanelShell>
    );
  }
  const variables = Object.entries(instance.variables ?? {});
  return (
    <PanelShell panel="data" context={context}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1" data-instance={instance.instance}>
        <dt className="text-muted-foreground">Instance</dt>
        <dd>
          <span className="font-mono">{instance.instance}</span> ({instance.process})
        </dd>
        <dt className="text-muted-foreground">Status</dt>
        <dd>
          <StatusBadge status={instance.status} />
        </dd>
        <dt className="text-muted-foreground">Active path</dt>
        <dd>{instance.path.join(" / ") || "(ended)"}</dd>
        {context.picked?.instance === instance.instance ? (
          <>
            <dt className="text-muted-foreground">Picked state</dt>
            <dd>{context.picked.state}</dd>
          </>
        ) : null}
      </dl>
      <Table aria-label="Variables">
        <TableBody>
          {variables.length ? (
            variables.map(([name, value]) => (
              <TableRow key={name}>
                <TableHead scope="row">{name}</TableHead>
                <TableCell>
                  <code className="font-mono">{JSON.stringify(value)}</code>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell>No variables.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </PanelShell>
  );
}

/** A labelled input with an Add/Run button: the watches' and the console's. */
function ExpressionForm({
  label,
  disabled,
  onSubmit,
}: {
  label: string;
  disabled?: boolean;
  onSubmit(expression: string): void;
}) {
  const [value, setValue] = useState("");
  const id = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        onSubmit(value.trim());
        setValue("");
      }}
    >
      <Field orientation="horizontal" data-disabled={disabled || undefined}>
        <FieldLabel htmlFor={id} className="sr-only">
          Expression
        </FieldLabel>
        <Input
          id={id}
          placeholder="Expression"
          className="font-mono"
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" size="sm" variant="outline" disabled={disabled}>
          {label === "Run" ? (
            <PlayIcon data-icon="inline-start" />
          ) : (
            <PlusIcon data-icon="inline-start" />
          )}
          {label}
        </Button>
      </Field>
    </form>
  );
}

const valueText = (v: { value?: unknown; error?: string }) =>
  v.error !== undefined ? `error: ${v.error}` : JSON.stringify(v.value);

/** The watches (CEL subset), each evaluated in each instance in focus at the cursor. */
export function WatchesPanel(p: ComponentProps) {
  const { context, watches, page } = usePanelModel(p, "watches");
  const list = listOf<WatchView>(watches);
  const paged = page && page.shown < page.total ? page : undefined;
  const expressions = list.map((w) => w.expression);
  const set = (next: string[]) => void act(p, A.watches.set, { watches: next });
  return (
    <PanelShell panel="watches" context={context}>
      {paged ? (
        <p className="text-muted-foreground">
          Evaluated over the first {paged.shown} of {paged.total} instances in focus.
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {list.map((w) => (
          <li key={w.expression} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <code className="font-mono font-medium">{w.expression}</code>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label={`Remove ${w.expression}`}
                onClick={() => set(expressions.filter((e) => e !== w.expression))}
              >
                <XIcon />
              </Button>
            </div>
            <ul className="flex flex-col gap-0.5 pl-4">
              {w.values.map((v) => (
                <li key={v.instance} className={cn(v.error !== undefined && "text-destructive")}>
                  <span className="text-muted-foreground">{v.instance}:</span>{" "}
                  <code className="font-mono">{valueText(v)}</code>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <ExpressionForm
        label="Add"
        disabled={context.mode === "definition"}
        onSubmit={(e) => set([...expressions, e])}
      />
    </PanelShell>
  );
}

const KINDS: BreakpointKind[] = ["state", "event", "spawn", "data", "check"];
/** The field of a breakpoint each kind's target fills. */
const TARGET: Record<BreakpointKind, keyof Breakpoint> = {
  state: "state",
  event: "event",
  spawn: "child",
  data: "key",
  check: "check",
};

const describe = (b: BreakpointState) =>
  `${b.kind} ${text(b[TARGET[b.kind]] ?? "any")}${b.process ? ` in ${b.process}` : ""}${b.condition ? ` if ${b.condition}` : ""}${b.hitCondition ? ` hits ${b.hitCondition}` : ""}`;

/** Run control's breakpoints: listed with their hits; added, enabled or removed on a live run. */
export function BreakpointsPanel(p: ComponentProps) {
  const { context, breakpoints } = usePanelModel(p, "breakpoints");
  const list = listOf<BreakpointState>(breakpoints);
  const live = isLive(context);
  const [kind, setKind] = useState<BreakpointKind>("state");
  const [target, setTarget] = useState("");
  const [process, setProcess] = useState("");
  const [condition, setCondition] = useState("");
  const idBase = useId();
  const set = (next: Breakpoint[]) => void act(p, A.breakpoints.set, { breakpoints: next });
  const strip = ({ hits: _h, error: _e, ...b }: BreakpointState): Breakpoint => b;
  return (
    <PanelShell panel="breakpoints" context={context}>
      {list.length ? (
        <ul className="flex flex-col gap-1">
          {list.map((b) => (
            <li key={b.id} data-breakpoint={b.id} className="flex flex-wrap items-center gap-2">
              <Field orientation="horizontal" className="w-auto" data-disabled={!live || undefined}>
                <Checkbox
                  id={`${idBase}-${b.id}`}
                  checked={b.enabled !== false}
                  disabled={!live}
                  onCheckedChange={(on) =>
                    set(
                      list.map((o) =>
                        o.id === b.id ? { ...strip(o), enabled: on === true } : strip(o),
                      ),
                    )
                  }
                />
                <FieldLabel htmlFor={`${idBase}-${b.id}`} className="font-normal">
                  {describe(b)}
                </FieldLabel>
              </Field>
              <Badge variant="secondary" className="tabular-nums">
                {b.hits} hits
              </Badge>
              {b.error ? <span className="text-destructive">{b.error}</span> : null}
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={!live}
                aria-label={`Remove ${describe(b)}`}
                onClick={() => set(list.filter((o) => o.id !== b.id).map(strip))}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <PanelEmpty>No breakpoints.</PanelEmpty>
      )}
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const added: Breakpoint = {
            kind,
            ...(target ? { [TARGET[kind]]: target } : {}),
            ...(process ? { process } : {}),
            ...(condition ? { condition } : {}),
          };
          set([...list.map(strip), added]);
          setTarget("");
          setCondition("");
        }}
      >
        <NativeSelect
          aria-label="Kind"
          value={kind}
          disabled={!live}
          onChange={(e) => setKind(e.target.value as BreakpointKind)}
        >
          {KINDS.map((k) => (
            <NativeSelectOption key={k} value={k}>
              {k}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Input
          className="h-8 w-32"
          aria-label="Target"
          placeholder={TARGET[kind]}
          value={target}
          disabled={!live}
          onChange={(e) => setTarget(e.target.value)}
        />
        <Input
          className="h-8 w-32"
          aria-label="Process"
          placeholder="process"
          value={process}
          disabled={!live}
          onChange={(e) => setProcess(e.target.value)}
        />
        <Input
          className="h-8 w-40 font-mono"
          aria-label="Condition"
          placeholder="condition"
          value={condition}
          disabled={!live}
          onChange={(e) => setCondition(e.target.value)}
        />
        <Button type="submit" size="sm" variant="outline" disabled={!live}>
          <PlusIcon data-icon="inline-start" />
          Add
        </Button>
      </form>
    </PanelShell>
  );
}

/** The proposals a paused run holds, each releasable; forcing an event into an instance. */
export function HeldEventsPanel(p: ComponentProps) {
  const { context, held } = usePanelModel(p, "held");
  const list = listOf<NonNullable<typeof held>[number]>(held);
  const live = isLive(context);
  const [event, setEvent] = useState("");
  const [instance, setInstance] = useState("");
  return (
    <PanelShell panel="held" context={context}>
      {list.length ? (
        <ul className="flex flex-col gap-1">
          {list.map((h) => (
            <li key={h.id} data-instance={h.instance} className="flex flex-wrap items-center gap-2">
              <code className="font-mono font-medium">{h.event}</code>
              <span className="text-muted-foreground">
                in <span className="font-mono">{h.instance}</span> ({h.source})
              </span>
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={!live}
                onClick={() => void act(p, A.held.release, { instance: h.instance })}
              >
                <PlayIcon data-icon="inline-start" />
                Release
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <PanelEmpty>Nothing held.</PanelEmpty>
      )}
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!event) return;
          const into = instance || context.picked?.instance;
          void act(p, A.held.force, { event, ...(into ? { instance: into } : {}) });
          setEvent("");
        }}
      >
        <Input
          className="h-8 w-32 font-mono"
          aria-label="Event"
          placeholder="event"
          value={event}
          disabled={!live}
          onChange={(e) => setEvent(e.target.value)}
        />
        <Input
          className="h-8 w-32 font-mono"
          aria-label="Instance"
          placeholder={context.picked?.instance ?? ROOT_INSTANCE}
          value={instance}
          disabled={!live}
          onChange={(e) => setInstance(e.target.value)}
        />
        <Button type="submit" size="sm" variant="outline" disabled={!live}>
          <ZapIcon data-icon="inline-start" />
          Force
        </Button>
      </form>
    </PanelShell>
  );
}

/** Expressions (CEL subset) over the instances at the cursor; Datalog queries come later. */
export function QueryConsole(p: ComponentProps) {
  const { context, results } = usePanelModel(p, "console");
  const list = listOf<ConsoleResult>(results);
  return (
    <PanelShell panel="console" context={context}>
      <p className="text-muted-foreground">
        CEL expressions over the instances at the cursor. Datalog queries over the history come
        later.
      </p>
      <ol className="flex flex-col gap-2">
        {list.map((r, i) => (
          <li key={i} className="flex flex-col gap-0.5">
            <code className="font-mono font-medium">{r.expression}</code>
            {r.error !== undefined ? (
              <span className="pl-4 text-destructive">{r.error}</span>
            ) : (
              <ul className="flex flex-col gap-0.5 pl-4">
                {(r.values ?? []).map((v) => (
                  <li key={v.instance}>
                    <span className="text-muted-foreground">{v.instance}:</span>{" "}
                    <code className="font-mono">{valueText(v)}</code>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      <ExpressionForm
        label="Run"
        disabled={context.mode === "definition"}
        onSubmit={(expression) => void act(p, A.console.query, { expression })}
      />
      <Button
        type="button"
        size="xs"
        variant="ghost"
        className="self-start"
        onClick={() => void act(p, A.console.clear)}
      >
        <EraserIcon data-icon="inline-start" />
        Clear
      </Button>
    </PanelShell>
  );
}
