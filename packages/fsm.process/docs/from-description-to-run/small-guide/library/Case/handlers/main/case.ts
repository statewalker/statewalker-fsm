import { change, listen } from "../../lib/facts.ts";
import { load, once } from "../../lib/records.ts";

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
/** A question whether to close, asked before something new came, is void. */
export async function Open(ctx) {
  const { desk } = await load(ctx);
  for (const id of Object.keys(desk))
    if (desk[id].kind === "close")
      await change(ctx, "desk", id, (d) => ({ ...d, closed: d.closed ?? "void" }));
}
export async function AskClose(ctx) {
  const { asked, end } = ctx.variables;
  const { plan } = await load(ctx);
  await once(ctx, "desk", asked, {
    kind: "close",
    end,
    why: plan.it.ends.find((x) => x.id === end).says,
  });
}
