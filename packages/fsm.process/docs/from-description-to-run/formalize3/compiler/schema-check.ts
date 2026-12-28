// A small JSON Schema validator: the subset model.schema.json uses ($ref to #/$defs, type, enum, const,
// required, properties, additionalProperties, items, minItems, minLength, pattern, minimum, oneOf, allOf).
type S = Record<string, any>;

export function validateSchema(root: S, value: unknown): string[] {
  const out: string[] = [];
  const resolve = (s: S): S => (s.$ref ? resolve(root.$defs[s.$ref.replace("#/$defs/", "")]) : s);
  const typeOf = (v: unknown) =>
    v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v;
  /** What an object of this shape takes, for whoever guessed: `after?: string, event: string`. */
  const takes = (s0: S, but: string[] = []) => {
    const s = resolve(s0);
    const need = new Set(s.required ?? []);
    const props = Object.entries<S>(s.properties ?? {}).filter(([k]) => !but.includes(k));
    return props
      .map(
        ([k, x]) => `${k}${need.has(k) ? "" : "?"}: ${[resolve(x).type ?? "any"].flat().join("|")}`,
      )
      .join(", ");
  };
  const check = (s0: S, v: unknown, at: string, sink: string[]) => {
    const s = resolve(s0);
    if (s.type) {
      const t = typeOf(v);
      const ok = Array.isArray(s.type)
        ? s.type.includes(t)
        : s.type === t || (s.type === "number" && t === "integer");
      if (!ok) {
        const shape = s.type === "object" && s.properties ? ` ({ ${takes(s)} })` : "";
        sink.push(`${at}: expected ${s.type}${shape}, got ${t}`);
        return;
      }
    }
    if (s.const !== undefined && v !== s.const)
      sink.push(`${at}: must be ${JSON.stringify(s.const)}`);
    if (s.enum && !s.enum.includes(v))
      sink.push(`${at}: ${JSON.stringify(v)} is not one of ${s.enum.join(", ")}`);
    if (typeof v === "string") {
      if (s.minLength && v.length < s.minLength) sink.push(`${at}: shorter than ${s.minLength}`);
      if (s.pattern && !new RegExp(s.pattern).test(v))
        sink.push(`${at}: ${JSON.stringify(v)} does not match ${s.pattern}`);
    }
    if (typeof v === "number" && s.minimum !== undefined && v < s.minimum)
      sink.push(`${at}: below ${s.minimum}`);
    if (Array.isArray(v)) {
      if (s.minItems && v.length < s.minItems)
        sink.push(`${at}: needs at least ${s.minItems} item(s)`);
      if (s.items) for (const [i, x] of v.entries()) check(s.items, x, `${at}[${i}]`, sink);
    }
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const o = v as Record<string, unknown>;
      for (const r of s.required ?? []) if (!(r in o)) sink.push(`${at}: missing ${r}`);
      for (const [k, x] of Object.entries(o)) {
        if (s.properties && k in s.properties) check(s.properties[k], x, `${at}.${k}`, sink);
        else if (s.additionalProperties && typeof s.additionalProperties === "object")
          check(s.additionalProperties, x, `${at}.${k}`, sink);
      }
    }
    if (v && typeof v === "object" && !Array.isArray(v) && s.additionalProperties === false) {
      const strange = Object.keys(v).filter((k) => !s.properties || !(k in s.properties));
      const left = takes(s, Object.keys(v));
      if (strange.length)
        sink.push(
          `${at}: unknown ${strange.length > 1 ? "properties" : "property"} ${strange.join(", ")}${left ? ` (it also takes ${left})` : ""}`,
        );
    }
    for (const a of s.allOf ?? []) check(a, v, at, sink);
    if (s.oneOf) {
      const fits = s.oneOf.map((a: S) => {
        const e: string[] = [];
        check(a, v, at, e);
        return e;
      });
      const n = fits.filter((e: string[]) => !e.length).length;
      if (n !== 1)
        sink.push(
          n === 0
            ? `${at}: fits none of its forms (${fits.map((e: string[]) => e[0]).join("; ")})`
            : `${at}: fits ${n} of its forms`,
        );
    }
  };
  check(root, value, "model", out);
  return out;
}
