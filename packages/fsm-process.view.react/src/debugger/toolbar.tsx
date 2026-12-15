// The toolbar: Run control at the live edge (continue, pause, the steps), the cursor behind it
// (the same commands move it, and Back), Restart from here, Cancel and Terminate; Start for a
// definition, with an input per parameter of its schema.

import { DEBUGGER_ACTIONS } from "@statewalker/fsm-process.core";
import { Button, Input, Separator } from "@statewalker/ui.view.shadcn";
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  BanIcon,
  OctagonXIcon,
  PauseIcon,
  PlayIcon,
  RedoIcon,
  RotateCcwIcon,
  StepForwardIcon,
  UndoIcon,
} from "lucide-react";
import { useContext, useEffect, useId, useState } from "react";
import { Badge } from "../ui/badge.tsx";
import { Checkbox } from "../ui/checkbox.tsx";
import { Field, FieldLabel } from "../ui/field.tsx";
import { NativeSelect, NativeSelectOption } from "../ui/native-select.tsx";
import type { ComponentProps } from "../view-renderer/index.ts";
import {
  act,
  DebuggerHostContext,
  PanelShell,
  stampClock,
  text,
  usePanelModel,
} from "./common.tsx";
import {
  type ParameterSchema,
  parameterInputs,
  parametersOf,
  type Typed,
} from "./start-parameters.ts";

const A = DEBUGGER_ACTIONS.toolbar;

export function RunToolbar(p: ComponentProps) {
  const { context, control, started, parameters } = usePanelModel(p, "toolbar");
  const host = useContext(DebuggerHostContext);
  useEffect(() => {
    if (typeof started === "string" && started) host?.open({ run: started });
  }, [started, host]);

  if (context.mode === "definition") {
    return (
      <PanelShell panel="toolbar" context={context}>
        <StartDefinition
          process={text(context.process)}
          schema={parameters as ParameterSchema | null | undefined}
          start={(paused, values) =>
            void act(p, A.start, {
              ...(paused ? { paused: true } : {}),
              ...(Object.keys(values).length ? { parameters: values } : {}),
            })
          }
        />
      </PanelShell>
    );
  }

  const live = context.live === true;
  const behind = context.cursor !== undefined;
  const atEdge = live && !behind;
  const status = control?.status;
  const stopped = control?.stopped;
  const mode = !live
    ? `finished: read-only${behind ? `, at ${stampClock(context.cursor)}` : ""}`
    : behind
      ? `behind the live edge, at ${stampClock(context.cursor)}`
      : `live, ${text(status)}`;
  return (
    <PanelShell panel="toolbar" context={context}>
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Commands">
        <Button
          type="button"
          size="sm"
          disabled={!behind && !live}
          onClick={() => void act(p, A.continue)}
        >
          <PlayIcon data-icon="inline-start" />
          Continue
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!atEdge || status !== "running"}
          onClick={() => void act(p, A.pause)}
        >
          <PauseIcon data-icon="inline-start" />
          Pause
        </Button>
        <Separator orientation="vertical" className="mx-1 h-6 max-md:hidden" />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void act(p, A.step, { kind: "into" })}
        >
          <ArrowDownToLineIcon data-icon="inline-start" />
          Step into
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void act(p, A.step, { kind: "over" })}
        >
          <RedoIcon data-icon="inline-start" />
          Step over
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void act(p, A.step, { kind: "out" })}
        >
          <ArrowUpFromLineIcon data-icon="inline-start" />
          Step out
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void act(p, A.back, { kind: "into" })}
        >
          <UndoIcon data-icon="inline-start" />
          Back
        </Button>
        <Separator orientation="vertical" className="mx-1 h-6 max-md:hidden" />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void act(p, A.restart, {})}
        >
          <RotateCcwIcon data-icon="inline-start" />
          Restart from here
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!live}
          onClick={() => void act(p, A.cancel)}
        >
          <BanIcon data-icon="inline-start" />
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={!live}
          onClick={() => void act(p, A.terminate)}
        >
          <OctagonXIcon data-icon="inline-start" />
          Terminate
        </Button>
        <Badge variant="outline" data-testid="debugger-mode">
          {mode}
        </Badge>
        {stopped && atEdge ? (
          <Badge variant="secondary">
            stopped: {stopped.reason}
            {stopped.instance ? ` in ${stopped.instance}` : ""}
            {stopped.event ? ` (${stopped.event})` : ""}
          </Badge>
        ) : null}
      </div>
    </PanelShell>
  );
}

/**
 * Start for a definition: an input per parameter of its schema (start-parameters.ts), Start and
 * Start paused once every required one is given.
 */
function StartDefinition({
  process,
  schema,
  start,
}: {
  process: string;
  schema: ParameterSchema | null | undefined;
  start(paused: boolean, values: Record<string, unknown>): void;
}) {
  const [typed, setTyped] = useState<Typed>({});
  const idBase = useId();
  const { values, ready } = parametersOf(schema, typed);
  return (
    <div className="flex flex-wrap items-end gap-3" role="toolbar" aria-label="Commands">
      <Badge variant="outline" className="self-center">
        {process}: a definition, no run yet
      </Badge>
      {parameterInputs(schema).map((input) => {
        const set = (value: string | boolean) => setTyped((t) => ({ ...t, [input.name]: value }));
        const id = `${idBase}-${input.name}`;
        if (input.kind === "checkbox") {
          return (
            <Field key={input.name} orientation="horizontal" className="w-auto self-center">
              <Checkbox
                id={id}
                checked={typed[input.name] === true}
                onCheckedChange={(on) => set(on === true)}
              />
              <FieldLabel htmlFor={id} className="font-normal">
                {input.label}
              </FieldLabel>
            </Field>
          );
        }
        if (input.kind === "choice") {
          return (
            <Field key={input.name} className="w-auto">
              <FieldLabel htmlFor={id}>{input.label}</FieldLabel>
              <NativeSelect
                id={id}
                value={String(typed[input.name] ?? "")}
                onChange={(e) => set(e.target.value)}
              >
                <NativeSelectOption value="" />
                {input.options.map((option, index) => (
                  <NativeSelectOption key={option} value={String(index)}>
                    {option}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          );
        }
        return (
          <Field key={input.name} className="w-48">
            <FieldLabel htmlFor={id}>{input.label}</FieldLabel>
            <Input
              id={id}
              type={input.kind === "number" ? "number" : "text"}
              value={String(typed[input.name] ?? "")}
              onChange={(e) => set(e.target.value)}
            />
          </Field>
        );
      })}
      <Button type="button" size="sm" disabled={!ready} onClick={() => start(false, values)}>
        <PlayIcon data-icon="inline-start" />
        Start
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={!ready}
        onClick={() => start(true, values)}
      >
        <StepForwardIcon data-icon="inline-start" />
        Start paused
      </Button>
    </div>
  );
}
