// A scripted stand-in's view of its call's declared inputs (#312): reading a name the state does
// not declare still gives `undefined`, as on a plain object, but leaves a warning the scripted
// adapter puts in the call's events, so a typo or a missing declaration shows in the run. The one
// definition both the engine's isolate and an isolated stand-in's worker run (the worker from
// this function's source).

export type GuardedInputs = {
  /** The inputs as the stand-in reads them. */
  inputs: Record<string, unknown>;
  /** The warnings since the last take, each once per name. */
  takeWarnings(): string[];
};

/**
 * Guards a call's inputs. Self-contained: the worker runs it from its source, so it follows the
 * rules of trigger-api.ts's shipped functions (no named arrows or function expressions).
 */
export function guardInputs(inputs: Record<string, unknown>, state: string): GuardedInputs {
  const warnings: string[] = [];
  const reported = new Set<string>();
  const declared = Object.keys(inputs);
  // Names JSON, promises and inspection read: not a stand-in reading an input.
  const plain = new Set(["then", "toJSON", ...Object.getOwnPropertyNames(Object.prototype)]);
  const guarded = new Proxy(inputs, {
    get(target, key, receiver) {
      if (
        typeof key === "string" &&
        !Object.hasOwn(target, key) &&
        !plain.has(key) &&
        !reported.has(key)
      ) {
        reported.add(key);
        warnings.push(
          `warning: the stand-in of ${state} read the input "${key}", which ${state} does not declare (declared: ${declared.join(", ") || "none"})`,
        );
      }
      return Reflect.get(target, key, receiver);
    },
  });
  // A method, not an arrow: a build's keepNames wraps a named arrow in a helper the worker does
  // not have (statewalker-fsm#368).
  return {
    inputs: guarded,
    takeWarnings() {
      return warnings.splice(0);
    },
  };
}

/** {@link guardInputs}'s source, for the isolate's worker. */
export const guardInputsSource = () => `const guardInputs = (${guardInputs.toString()});\n`;
