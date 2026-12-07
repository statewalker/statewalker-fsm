// PROTOTYPE - throwaway. The adapter: mirrors state data into a keyed slot and its intents into
// shared-commands declarations. The engine stays the source of truth; the slot and the commands
// are the in-process faces through which views read the data and send writes.

import {
  Command,
  type Commands,
  type MutableCommandsRegistry,
  passthrough,
} from "@statewalker/shared-commands";
import { defineKeyedSlot, type Slots } from "@statewalker/shared-slots";
import type { StateDataChange } from "./engine.ts";
import type { Answerer, StateData, WriteRequest, WriteResult } from "./state-data.ts";

export interface SlotIntent {
  readonly name: string;
  readonly label: string;
  call(input: Record<string, unknown>, by?: Answerer): Promise<WriteResult>;
}

/** One entry of state data as views see it: the data plus the writes it allows. */
export interface StateDataEntry {
  readonly data: StateData;
  answer(value: Record<string, unknown>, by?: Answerer): Promise<WriteResult>;
  decline(reason: string, by?: Answerer): Promise<WriteResult>;
  readonly intents: readonly SlotIntent[];
}

export const stateDataSlot = defineKeyedSlot<StateDataEntry>("fsm-process:state-data");

/** Anything that holds state data: the engine, or a remote client of it. */
export interface StateDataSource {
  observe(listener: (change: StateDataChange) => void): () => void;
  write(w: WriteRequest): Promise<WriteResult>;
}

export const ANONYMOUS: Answerer = { id: "anonymous", kind: "person" };

export function entryOf(data: StateData, source: StateDataSource): StateDataEntry {
  const at = { address: data.address, version: data.version };
  return {
    data,
    answer: (value, by = ANONYMOUS) => source.write({ ...at, op: "answer", value, by }),
    decline: (reason, by = ANONYMOUS) => source.write({ ...at, op: "decline", reason, by }),
    intents: data.intents.map((i) => ({
      name: i.name,
      label: i.label,
      call: (input, by = ANONYMOUS) =>
        source.write({ ...at, op: "intent", name: i.name, input, by }),
    })),
  };
}

export type IntentPayload = { input: Record<string, unknown>; by?: Answerer };

export const intentCommandKey = (address: string, name: string) =>
  `fsm-process:intent:${address}#${name}`;

/**
 * Mirrors the source into `slots` (one registration per address: registered when it appears,
 * replaced on each new version, disposed when it goes) and, when given, publishes each intent as a
 * command declaration in `registry` with a listener on `commands` that performs the write.
 */
export function mirrorStateData(
  source: StateDataSource,
  slots: Slots,
  bus?: { commands: Commands; registry: MutableCommandsRegistry },
): () => void {
  const registered = new Map<string, () => void>();
  const published = new Map<string, () => void>();
  const withdrawCommands = (address: string, keep: Set<string> = new Set()) => {
    for (const [key, dispose] of published) {
      if (key.startsWith(intentCommandKey(address, "")) && !keep.has(key)) {
        dispose();
        published.delete(key);
      }
    }
  };
  const off = source.observe((change) => {
    const address = change.type === "set" ? change.data.address : change.address;
    registered.get(address)?.();
    registered.delete(address);
    if (change.type === "removed") return withdrawCommands(address);
    registered.set(address, slots.register(stateDataSlot, address, entryOf(change.data, source)));
    if (!bus) return;
    const keys = new Set(change.data.intents.map((i) => intentCommandKey(address, i.name)));
    withdrawCommands(address, keys);
    for (const intent of change.data.intents) {
      const key = intentCommandKey(address, intent.name);
      if (published.has(key)) continue;
      const decl = Command.required(key)
        .input(passthrough<IntentPayload>())
        .output(passthrough<WriteResult>())
        .label(intent.label)
        .build();
      bus.registry.set(decl);
      const unlisten = bus.commands.listen(decl, (cmd) => {
        const current = slots.get(stateDataSlot, address);
        const call = current?.intents.find((i) => i.name === intent.name)?.call;
        return call
          ? call(cmd.payload.input, cmd.payload.by)
          : Promise.resolve({ accepted: false, refusal: "gone" });
      });
      published.set(key, () => {
        unlisten();
        bus.registry.remove(key);
      });
    }
  });
  return () => {
    off();
    for (const dispose of registered.values()) dispose();
    for (const dispose of published.values()) dispose();
    registered.clear();
    published.clear();
  };
}

export type EntryChange =
  | { type: "set"; entry: StateDataEntry }
  | { type: "removed"; last: StateDataEntry };

/**
 * Observes the slot as a list of changes. A replacement is a dispose then a register, so the slot
 * shows a moment without the entry; changes are therefore reconciled once per microtask, and a
 * replaced entry reads as one `set`. A removal carries the last version the slot held (watched
 * synchronously), so a request answered and withdrawn in one turn still reads as answered.
 */
export function observeEntries(
  slots: Slots,
  onChanges: (changes: EntryChange[]) => void,
): () => void {
  let seen = new Map<string, StateDataEntry>();
  const latest = new Map<string, StateDataEntry>();
  let scheduled = false;
  let live = true;
  const reconcile = () => {
    scheduled = false;
    if (!live) return;
    const now = new Map(slots.getSnapshot(stateDataSlot));
    const changes: EntryChange[] = [];
    for (const [address, last] of seen) {
      if (!now.has(address)) changes.push({ type: "removed", last: latest.get(address) ?? last });
    }
    latest.clear();
    for (const [address, entry] of now)
      if (seen.get(address) !== entry) changes.push({ type: "set", entry });
    seen = now;
    if (changes.length > 0) onChanges(changes);
  };
  reconcile();
  const off = slots.observe(stateDataSlot, (entries) => {
    for (const [address, entry] of entries) latest.set(address, entry);
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(reconcile);
    }
  });
  return () => {
    live = false;
    off();
  };
}
