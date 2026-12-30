import { change, listen } from "../../lib/facts.ts";
import { load, once } from "../../lib/records.ts";
import { CASE } from "../../lib/rules.ts";

export async function Running(ctx) {
  ctx.spawn("clerk", { process: "Clerk", parameters: {} });
  await listen(
    ctx,
    async (e, n) => {
      if (e.plan) await once(ctx, "plan", "it", e.plan);
      for (const [who, p] of Object.entries(e.cast ?? {}))
        await change(ctx, "cast", who, (old) => ({
          ...old,
          roles: [...new Set([...(old?.roles ?? []), ...p.roles])],
          ...(p.standIn ? { standIn: true } : {}),
        }));
      const { plan: _, id: _id, cast, ...entry } = e;
      await once(ctx, "inbox", n, {
        ...entry,
        ...(cast ? { joined: Object.keys(cast) } : {}),
        ...(e.kind === "start" || e.kind === "joined" ? { settled: true } : {}),
      });
    },
    (e) => [
      ...(e.plan?.storylines ?? []).map((l) => ["Line", { line: l.id }]),
      ...Object.keys(e.cast ?? {}).flatMap((person) => [
        ["Post", { person }],
        ["Owes", { person }],
      ]),
    ],
  );
}
const STUCK =
  "Nobody owes anything and nothing is due, but the case is not at an end: nothing more will happen by itself.";
/** A question about the whole case, asked before something new came, is void. */
export async function Open(ctx) {
  const { desk } = await load(ctx);
  for (const id of Object.keys(desk))
    if (CASE.includes(desk[id].kind))
      await change(ctx, "desk", id, (d) => ({ ...d, closed: d.closed ?? "void" }));
}
export async function AskClose(ctx) {
  const { asked, end, waiting } = ctx.variables;
  const { plan } = await load(ctx);
  const question = end
    ? { kind: "close", end, why: plan.it.ends.find((x) => x.id === end).says }
    : { kind: "stuck", waiting, why: STUCK };
  // Void, it is asked again; answered, it stays so.
  await change(ctx, "desk", asked, (d) => (d && d.closed !== "void" ? d : question));
}
