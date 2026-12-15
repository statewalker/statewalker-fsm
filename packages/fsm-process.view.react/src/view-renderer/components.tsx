// The basic components: Card, Column, Row, Text (Markdown-lite, a notice tone), TextField,
// ChoicePicker, CheckBox and Button, rendered from A2UI 1.0's basic catalog with shadcn/ui on
// Tailwind v4 (the kit, @statewalker/ui.view.shadcn, and this package's copies in src/ui), as
// the platform's renderer draws them.

import { ResolvedBinding } from "@a2ui/web_core";
import {
  type ActionStatus,
  actionStatusPath,
  type JsonObject,
} from "@statewalker/fsm-process.core/views";
import {
  CardContent,
  cn,
  Input,
  Label,
  Textarea,
  Button as UiButton,
  Card as UiCard,
} from "@statewalker/ui.view.shadcn";
import { createElement, Fragment, type ReactNode, useContext, useId } from "react";
import { Checkbox } from "../ui/checkbox.tsx";
import { Radio } from "../ui/radio.tsx";
import { A2uiNode, childNodes, SurfaceCtx, useClientChanges, useOutcomes } from "./node.tsx";
import { type ComponentMap, type ComponentProps, ComponentRegistry } from "./registry.ts";

const str = (v: unknown) =>
  v === undefined || v === null ? "" : typeof v === "string" ? v : String(v);

/** Markdown-lite: a `#` heading line, `**bold**`, nothing else (text stays text). */
function markdown(text: string): ReactNode {
  const lines = text.split("\n").map((line) => {
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    const parts = (h ? (h[2] ?? "") : line).split(/\*\*(.*?)\*\*/g);
    const inline = parts.map((p, j) => (j % 2 ? createElement("b", null, p) : p));
    return createElement(
      h ? "h3" : "div",
      h ? { className: "text-base font-semibold tracking-tight" } : null,
      ...inline,
    );
  });
  return createElement(Fragment, null, ...lines);
}

function Text({ props, hints }: ComponentProps) {
  const t = str(props.text);
  if (!t) return null;
  const error = hints.tone === "error";
  const caption = props.variant === "caption";
  return (
    <div
      className={cn(
        "whitespace-pre-wrap",
        caption ? "text-xs text-muted-foreground" : "text-sm",
        error && "text-destructive",
      )}
      data-variant={str(props.variant) || undefined}
      role={error ? "alert" : undefined}
    >
      {markdown(t)}
    </div>
  );
}

function TextField({ props, write, pathOf, client, surfaceId, readOnly }: ComponentProps) {
  useClientChanges(client, surfaceId);
  const id = useId();
  const variant = props.variant;
  const value = str(props.value);
  const path = pathOf("value");
  const pending = path ? client.hasPending(surfaceId, path) : false;
  const errors = (props.validationErrors as string[] | undefined) ?? [];
  const onText = (t: string) => {
    // a number field writes a number when the text reads back as the same number
    const n = Number(t.trim());
    void write("value", variant === "number" && t.trim() !== "" && String(n) === t.trim() ? n : t);
  };
  const required = ((props.checks as Array<{ condition?: { "@call"?: string } }>) ?? []).some(
    (c) => c.condition?.["@call"] === "required",
  );
  const invalid = value !== "" && errors.length > 0;
  const common = {
    id,
    value,
    disabled: readOnly || !path,
    "aria-invalid": invalid || undefined,
    "data-pending": pending || undefined,
    placeholder: str(props.placeholder) || undefined,
  };
  return (
    <div className="flex min-w-[min(12rem,100%)] flex-1 flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {str(props.label)}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        ) : null}
      </Label>
      {variant === "longText" ? (
        <Textarea
          {...common}
          className="min-h-24 aria-invalid:border-destructive"
          onChange={(e) => onText(e.target.value)}
        />
      ) : (
        <Input
          {...common}
          className="aria-invalid:border-destructive"
          type={variant === "obscured" ? "password" : "text"}
          inputMode={variant === "number" ? "decimal" : undefined}
          onChange={(e) => onText(e.target.value)}
        />
      )}
      {invalid ? <span className="text-xs text-destructive">{errors[0]}</span> : null}
    </div>
  );
}

const getAt = (model: JsonObject, path: string): unknown =>
  path
    .split("/")
    .slice(1)
    .map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce<unknown>(
      (v, key) => (v && typeof v === "object" ? (v as Record<string, unknown>)[key] : undefined),
      model,
    );

/** A2UI's button variants as the kit's: primary filled, borderless a ghost, the rest outlined. */
const VARIANT = { primary: "default", borderless: "ghost", default: "outline" } as const;

/** A button: pressing it runs its event through web_core, which resolves the event's context
 * (the version shown, as `base`) and hands it to the client stub. While the run is out it shows
 * busy; a failed run shows its error to the runner, and so does a run interrupted by a reconnection
 * (its outcome is unknown). */
function Button({ props, node, client, surfaceId }: ComponentProps) {
  useClientChanges(client, surfaceId);
  const mirror = useContext(SurfaceCtx)?.mirror;
  useOutcomes(mirror, surfaceId);
  const raw = client.surface(surfaceId)?.components.find((c) => c.id === node.componentId) as
    | { action?: { event?: { name?: string } } }
    | undefined;
  const event = raw?.action?.event?.name;
  const status = event
    ? (getAt(client.model(surfaceId), actionStatusPath(event)) as ActionStatus | undefined)
    : undefined;
  const busy = status?.status === "running";
  const outcome = event && !busy ? mirror?.runOutcome(surfaceId, event) : undefined;
  const problem =
    status?.status === "failed" && status.error
      ? status.error
      : outcome && !outcome.accepted && "interrupted" in outcome
        ? `interrupted: ${outcome.detail}`
        : undefined;
  const variant = VARIANT[str(props.variant) as keyof typeof VARIANT] ?? "outline";
  return (
    <span className="inline-flex flex-col gap-1">
      <UiButton
        type="button"
        size="sm"
        variant={variant}
        className={cn(variant === "ghost" && "h-7 justify-start px-2 font-normal")}
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={() => void (typeof props.action === "function" ? props.action() : undefined)}
      >
        <A2uiNode node={props.child} />
      </UiButton>
      {problem ? (
        <span className="max-w-64 text-xs text-destructive" role="status">
          {problem}
        </span>
      ) : null}
    </span>
  );
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(str) : v === undefined || v === null || v === "" ? [] : [str(v)];

/** A ChoicePicker: radio buttons (`mutuallyExclusive`, the default) or checkboxes
 * (`multipleSelection`). Its value is a list of strings, as A2UI 1.0 holds a choice; a pick writes
 * the whole list (a list of one for mutually exclusive options). */
function ChoicePicker({ props, write, pathOf, client, surfaceId, readOnly }: ComponentProps) {
  useClientChanges(client, surfaceId);
  const name = useId();
  const multiple = props.variant === "multipleSelection";
  const selected = strings(props.value);
  const path = pathOf("value");
  const disabled = readOnly || !path;
  const options = (props.options as Array<{ label?: unknown; value: string }> | undefined) ?? [];
  const errors = (props.validationErrors as string[] | undefined) ?? [];
  const pick = (value: string, on: boolean) => {
    const rest = selected.filter((v) => v !== value);
    void write("value", !multiple ? [value] : on ? [...rest, value] : rest);
  };
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-2"
      role={multiple ? "group" : "radiogroup"}
      aria-label={str(props.label) || undefined}
      data-pending={(path && client.hasPending(surfaceId, path)) || undefined}
    >
      {props.label ? (
        <legend className="mb-1.5 text-xs font-medium text-muted-foreground">
          {str(props.label)}
        </legend>
      ) : null}
      {options.map((o) => {
        const Input = multiple ? Checkbox : Radio;
        return (
          <label
            key={o.value}
            className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-70"
          >
            <Input
              name={name}
              value={o.value}
              checked={selected.includes(o.value)}
              disabled={disabled}
              onChange={(e) => pick(o.value, e.target.checked)}
            />
            {str(o.label instanceof ResolvedBinding ? o.label.value : (o.label ?? o.value))}
          </label>
        );
      })}
      {selected.length && errors.length ? (
        <span className="text-xs text-destructive">{errors[0]}</span>
      ) : null}
    </fieldset>
  );
}

/** A CheckBox: its value is a boolean. */
function CheckBox({ props, write, pathOf, client, surfaceId, readOnly }: ComponentProps) {
  useClientChanges(client, surfaceId);
  const path = pathOf("value");
  return (
    <label
      className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-70"
      data-pending={(path && client.hasPending(surfaceId, path)) || undefined}
    >
      <Checkbox
        checked={props.value === true}
        disabled={readOnly || !path}
        onChange={(e) => void write("value", e.target.checked)}
      />
      {str(props.label)}
    </label>
  );
}

const JUSTIFY: Record<string, string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  spaceBetween: "justify-between",
  spaceAround: "justify-around",
  spaceEvenly: "justify-evenly",
};
const ALIGN: Record<string, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};

/** The basic components by type. */
export const basicComponents: ComponentMap = {
  Text,
  TextField,
  Button,
  ChoicePicker,
  CheckBox,
  Card: ({ props }) => (
    <UiCard className="gap-0 py-0 shadow-xs">
      <CardContent className="p-4">
        <A2uiNode node={props.child} />
      </CardContent>
    </UiCard>
  ),
  Column: ({ props }) => (
    <div className={cn("flex min-w-0 flex-col gap-3", ALIGN[str(props.align)])}>
      {childNodes(props.children)}
    </div>
  ),
  Row: ({ props }) => (
    <div
      className={cn(
        "flex flex-wrap gap-2",
        ALIGN[str(props.align)] ?? "items-center",
        JUSTIFY[str(props.justify)],
      )}
    >
      {childNodes(props.children)}
    </div>
  ),
};

/** A registry with the basic components and `extra` over them. */
export function createRegistry(extra: ComponentMap = {}): ComponentRegistry {
  return new ComponentRegistry(basicComponents).register(extra);
}
