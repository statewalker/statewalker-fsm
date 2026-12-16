// The work the scale scenario does, counted through the ports it gives its engines (statewalker-fsm
// #195): calls and bytes through the run store, calls of process code. The counts are the same on
// every runner, unlike its times, so a regression that does more work fails on any runner; they
// are gated against SCALE_WORK_BUDGETS (core/budgets.ts).
import type {
  LoadedProcess,
  ProcessLoader,
  RunFiles,
  RunStore,
  ScaleWorkBudgets,
} from "../core/index.ts";

/** What the scale scenario did: run-store calls and bytes, and calls of process code. */
export type ScaleWork = {
  writes: number;
  appends: number;
  reads: number;
  lists: number;
  exists: number;
  removes: number;
  bytesWritten: number;
  bytesAppended: number;
  bytesRead: number;
  /** Handlers of process code called. */
  handlerCalls: number;
  /** Triggers of process code evaluated. */
  triggerEvaluations: number;
  /**
   * Values of watched data the engine read afresh for the triggers' evaluations: each value handed
   * to an evaluation that no earlier one was handed (statewalker-fsm#217). A join over `child:*`
   * that re-reads every child on each evaluation makes it grow with the square of the children.
   */
  triggerValues: number;
  /**
   * Values and listing entries handed to the triggers' evaluations, counted on every evaluation
   * (statewalker-fsm#272): what their code may scan. A join over `child:*` evaluated on every
   * child's change is handed every child each time: it grows with the square of the children.
   */
  triggerInputs: number;
};

export function newScaleWork(): ScaleWork {
  return {
    writes: 0,
    appends: 0,
    reads: 0,
    lists: 0,
    exists: 0,
    removes: 0,
    bytesWritten: 0,
    bytesAppended: 0,
    bytesRead: 0,
    handlerCalls: 0,
    triggerEvaluations: 0,
    triggerValues: 0,
    triggerInputs: 0,
  };
}

/** How each count reads in a message. */
const LABELS: Record<keyof ScaleWork, string> = {
  writes: "writes",
  appends: "appends",
  reads: "reads",
  lists: "lists",
  exists: "exists",
  removes: "removes",
  bytesWritten: "bytes written",
  bytesAppended: "bytes appended",
  bytesRead: "bytes read",
  handlerCalls: "handler calls",
  triggerEvaluations: "trigger evaluations",
  triggerValues: "trigger values read",
  triggerInputs: "trigger inputs handed",
};

/** The work counts over their budgets, each named with its count and its budget. */
export function overWorkBudget(work: ScaleWork, budgets: ScaleWorkBudgets): string[] {
  const over: string[] = [];
  for (const key of Object.keys(LABELS) as Array<keyof ScaleWork>) {
    if (work[key] > budgets[key]) over.push(`${LABELS[key]} ${work[key]} > ${budgets[key]}`);
  }
  return over;
}

/**
 * `store`, counting into `work`. The port's own methods are counted; anything else on its files
 * (the history's version control uses the whole files API: mkdir, stats, move…) passes through.
 */
export function countingRunStore(store: RunStore, work: ScaleWork): RunStore {
  const inner = store.files;
  const counted: RunFiles = {
    read(path, options) {
      work.reads++;
      return (async function* () {
        for await (const part of inner.read(path, options)) {
          work.bytesRead += part.byteLength;
          yield part;
        }
      })();
    },
    async write(path, content) {
      work.writes++;
      const parts: Uint8Array[] = [];
      for await (const part of content) {
        work.bytesWritten += part.byteLength;
        parts.push(part);
      }
      await inner.write(path, parts);
    },
    list(path, options) {
      work.lists++;
      return inner.list(path, options);
    },
    exists(path) {
      work.exists++;
      return inner.exists(path);
    },
    remove(path) {
      work.removes++;
      return inner.remove(path);
    },
  };
  const files = new Proxy(inner, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && Object.hasOwn(counted, prop)) {
        return counted[prop as keyof RunFiles];
      }
      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const append = store.append?.bind(store);
  return {
    ...store,
    files,
    ...(append
      ? {
          async append(path: string, bytes: Uint8Array) {
            work.appends++;
            work.bytesAppended += bytes.byteLength;
            await append(path, bytes);
          },
        }
      : { append: undefined }),
  };
}

/** `loader`, counting into `work` the handlers its processes call and the triggers they evaluate. */
export function countingLoader(loader: ProcessLoader, work: ScaleWork): ProcessLoader {
  // The values handed so far: one handed again (the same object) was not read again.
  const handed = new WeakSet<object>();
  const countValues = (values: Record<string, unknown>) => {
    for (const value of Object.values(values)) {
      if (typeof value !== "object" || value === null) work.triggerValues++;
      else if (!handed.has(value)) {
        handed.add(value);
        work.triggerValues++;
      }
    }
  };
  const count = ({ bundle, module }: LoadedProcess): LoadedProcess => {
    const handlers: typeof module.handlers = {};
    for (const [file, fns] of Object.entries(module.handlers)) {
      handlers[file] = {};
      for (const [name, fn] of Object.entries(fns)) {
        handlers[file][name] = ((...args: unknown[]) => {
          work.handlerCalls++;
          return (fn as (...a: unknown[]) => unknown)(...args);
        }) as typeof fn;
      }
    }
    const triggers: typeof module.triggers = {};
    for (const [name, trigger] of Object.entries(module.triggers)) {
      triggers[name] = {
        ...trigger,
        evaluate: (input) => {
          work.triggerEvaluations++;
          countValues(input.values);
          work.triggerInputs += Object.keys(input.values).length;
          for (const entries of Object.values(input.lists)) work.triggerInputs += entries.length;
          return trigger.evaluate(input);
        },
      };
    }
    return { bundle, module: { ...module, handlers, triggers } };
  };
  return {
    ...loader,
    load: (hash) => loader.load(hash).then(count),
  };
}
