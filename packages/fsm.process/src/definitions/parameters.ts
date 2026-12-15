// The parameters a run or a child instance starts with (statewalker/statewalker-fsm#218, #309):
// the `default` of each property of the process's `parameters` schema the start does not give,
// then a check against the schema. Every start goes through `startParameters`: the engine's
// `start` (and so the engine API, the CLI, the explorer, the debugger and the Durable Object, which
// all call it), a spawn's step check and its child's creation, and the build's rule B2.
import { checkSchema } from "./schema.ts";
import type { JsonSchema } from "./types.ts";

/** A start refused: its parameters do not match the process's `parameters` schema. */
export class ParametersError extends Error {
  constructor(
    /** The process's name. */
    readonly process: string,
    /** One message per problem, as `checkSchema` words it (`parameters.<name> is required`). */
    readonly problems: string[],
  ) {
    super(`the parameters of ${process}: ${problems.join("; ")}`);
    this.name = "ParametersError";
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A copy of `value` with the defaults of `schema`'s absent properties, at every object level. */
function withDefaults(schema: JsonSchema, value: Record<string, unknown>): Record<string, unknown> {
  const out = { ...value };
  for (const [name, property] of Object.entries(schema.properties ?? {})) {
    if (!(name in out)) {
      if (property.default !== undefined) out[name] = structuredClone(property.default);
    } else if (property.properties && isObject(out[name])) {
      out[name] = withDefaults(property, out[name]);
    }
  }
  return out;
}

/**
 * The parameters `process` starts with: `given` (copied) with the defaults of `schema`, checked
 * against it unless `check` is false (a continuation carries its run's variables over as they
 * were). A process with no schema takes any parameters. Throws a {@link ParametersError}.
 */
export function startParameters(
  process: string,
  schema: JsonSchema | undefined,
  given: Record<string, unknown> | undefined,
  { check = true }: { check?: boolean } = {},
): Record<string, unknown> {
  const copy = structuredClone(given ?? {});
  if (!schema) return copy;
  const parameters = withDefaults(schema, copy);
  const problems = check ? checkSchema(schema, parameters, "parameters") : [];
  if (problems.length) throw new ParametersError(process, problems);
  return parameters;
}
