// The debugger's Start of a definition (statewalker/statewalker-root#768): the inputs a
// process's parameter schema gives, and the values they send. A choice is typed as its option's
// index and sent as the enum's own value; objects and arrays get no input (the explorer's Start
// form takes them).

/** A process's parameters as its definition gives them: a JSON Schema of type object. */
export type ParameterSchema = {
  properties?: Record<string, { type?: string; title?: string; enum?: unknown[] }>;
  required?: string[];
};

export type ParameterInput =
  | { name: string; label: string; kind: "text" | "number" | "checkbox" }
  | { name: string; label: string; kind: "choice"; options: string[] };

/** What was typed, by parameter: a field's text, a checkbox's state, a choice's option index. */
export type Typed = Record<string, string | boolean | undefined>;

/** The inputs of a definition's parameters, required ones starred; none for objects, arrays. */
export function parameterInputs(schema: ParameterSchema | null | undefined): ParameterInput[] {
  const required = new Set(schema?.required ?? []);
  return Object.entries(schema?.properties ?? {}).flatMap(([name, p]): ParameterInput[] => {
    const label = `${p.title ?? name}${required.has(name) ? "*" : ""}`;
    if (Array.isArray(p.enum)) {
      return [{ name, label, kind: "choice", options: p.enum.map((v) => String(v)) }];
    }
    if (p.type === "boolean") return [{ name, label, kind: "checkbox" }];
    if (p.type === "number" || p.type === "integer") return [{ name, label, kind: "number" }];
    if (p.type === "object" || p.type === "array") return [];
    return [{ name, label, kind: "text" }];
  });
}

/** The values to start with, and whether every required parameter is given. */
export function parametersOf(
  schema: ParameterSchema | null | undefined,
  typed: Typed,
): { values: Record<string, unknown>; ready: boolean } {
  const values: Record<string, unknown> = {};
  for (const input of parameterInputs(schema)) {
    const t = typed[input.name];
    const property = schema?.properties?.[input.name];
    if (input.kind === "checkbox") values[input.name] = t === true;
    else if (t === undefined || t === "") continue;
    else if (input.kind === "choice") values[input.name] = property?.enum?.[Number(t)];
    else if (input.kind === "number") values[input.name] = Number(t);
    else values[input.name] = t;
  }
  const ready = (schema?.required ?? []).every((name) => values[name] !== undefined);
  return { values, ready };
}
