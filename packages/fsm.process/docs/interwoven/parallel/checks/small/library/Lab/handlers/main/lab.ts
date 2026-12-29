import { change, listen } from "../../lib/facts.ts";
/** An event is a list of values the light takes one after the other, and of children to start. */
export async function Serve(ctx) {
  await listen(
    ctx,
    async ({ payload: { values = [] } }, at) => {
      for (const [i, v] of values.entries())
        await change(ctx, "light", "light", (l = { n: 0, list: [] }) =>
          l.list.some((x) => x.at === at && x.i === i) ? l : { v, n: l.n + 1, list: [...l.list, { v, n: l.n + 1, at, i }] });
    },
    ({ payload: { children = [] } }) => children,
  );
}
