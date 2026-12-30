// The records, as a trigger and as a handler see them.
import { change, first, type View } from "./facts.ts";
import { FILES, type Records } from "./rules.ts";

// biome-ignore lint/suspicious/noExplicitAny: handlers are not typed
type Any = any;
const WATCH = ["clock", ...FILES.map((f) => `shared:/${f}.json`)];
/** What each file held last, read. Every waiting process looks at all files at each change, and most have not changed. */
const last = new Map<string, { text: string; value: Any }>();
/** Of the triggers only, which change nothing; a handler reads for itself (`load`). */
const seen = (d: View): Records =>
  Object.fromEntries(
    FILES.map((f) => {
      const text = d.get(`shared:/${f}.json`) ?? "{}";
      let was = last.get(f);
      if (was?.text !== text) {
        was = { text, value: JSON.parse(text) };
        last.set(f, was);
      }
      return [f, was.value];
    }),
  );
/** Which event comes, from the records and the process's own variables. */
export const when = (
  vars: string[],
  ...rules: [string, (r: Records, v: Any, reached: (t: number) => boolean, d: View) => Any][]
) => {
  const watch = [...WATCH, ...vars.map((v) => (v.includes(":") ? v : `var:${v}`))];
  return first(
    ...rules.map(
      ([event, holds]) =>
        [
          event,
          {
            watch,
            holds: (d: View) => {
              const v = Object.fromEntries(
                vars.map((x) => [x, d.get(x.includes(":") ? x : `var:${x}`)]),
              );
              return holds(seen(d), v, (t) => d.reached(t), d);
            },
          },
        ] as Any,
    ),
  );
};
export const load = async (ctx: Any): Promise<Records> =>
  Object.fromEntries(
    await Promise.all(
      FILES.map(async (f) => [
        f,
        JSON.parse((await ctx.shared.read(`${f}.json`))?.content ?? "{}"),
      ]),
    ),
  );
export const once = (ctx: Any, file: string, id: string, v: Any) =>
  change(ctx, file, id, (old) => old ?? v);
